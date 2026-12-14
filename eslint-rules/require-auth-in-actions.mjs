// Règle ESLint sur mesure (module 11) : dans un fichier 'use server', chaque fonction exportée
// (déclaration, fonction fléchée ou expression de fonction, export nommé ou par défaut, ou
// `export { f }`) appelle requireUser() dans une instruction de premier niveau de son corps :
//   await requireUser();   const user = await requireUser();   return requireUser();
// Un appel dans une condition, une boucle, un try ou une fonction imbriquée ne compte pas : il
// pourrait ne pas s'exécuter, ou son erreur être avalée. Une fonction fléchée à corps expression
// est acceptée si cette expression est l'appel lui-même (`async () => requireUser()`).
// Un export qui n'est pas une fonction (constante, type) est ignoré : Next le refuse déjà.
// Option `allow` : noms exportés dispensés, à déclarer fichier par fichier dans eslint.config.mjs
// (protégé par CODEOWNERS), jamais en commentaire eslint-disable.

const AUTH_FN = 'requireUser';

/** @param {import('estree').Node | null | undefined} node */
function isAuthCall(node) {
  let expr = node;
  if (expr?.type === 'AwaitExpression') expr = expr.argument;
  return expr?.type === 'CallExpression' && expr.callee.type === 'Identifier' && expr.callee.name === AUTH_FN;
}

/** Vrai si une instruction de premier niveau du corps est un appel à requireUser(). */
function callsAuth(fn) {
  if (fn.body.type !== 'BlockStatement') return isAuthCall(fn.body);
  return fn.body.body.some((statement) => {
    if (statement.type === 'ExpressionStatement') return isAuthCall(statement.expression);
    if (statement.type === 'ReturnStatement') return isAuthCall(statement.argument);
    if (statement.type === 'VariableDeclaration') return statement.declarations.some((d) => isAuthCall(d.init));
    return false;
  });
}

function isFunction(node) {
  return (
    node?.type === 'FunctionDeclaration' ||
    node?.type === 'FunctionExpression' ||
    node?.type === 'ArrowFunctionExpression'
  );
}

function hasUseServerDirective(program) {
  for (const statement of program.body) {
    if (statement.type !== 'ExpressionStatement' || typeof statement.directive !== 'string') return false;
    if (statement.directive === 'use server') return true;
  }
  return false;
}

/** Fonctions déclarées au premier niveau du fichier, par nom (pour `export { f }`). */
function topLevelFunctions(program) {
  const byName = new Map();
  for (const statement of program.body) {
    const declaration = statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
    if (declaration?.type === 'FunctionDeclaration' && declaration.id) byName.set(declaration.id.name, declaration);
    if (declaration?.type === 'VariableDeclaration') {
      for (const d of declaration.declarations) {
        if (d.id.type === 'Identifier' && isFunction(d.init)) byName.set(d.id.name, d.init);
      }
    }
  }
  return byName;
}

/** @type {import('eslint').Rule.RuleModule} */
const rule = {
  meta: {
    type: 'problem',
    docs: { description: "Dans un fichier 'use server', chaque fonction exportée appelle requireUser()." },
    schema: [
      {
        type: 'object',
        properties: { allow: { type: 'array', items: { type: 'string' }, uniqueItems: true } },
        additionalProperties: false,
      },
    ],
    messages: {
      missing:
        "Server action « {{name}} » : appeler requireUser() dans une instruction de premier niveau de la fonction (pas dans un if, un try ni une fonction imbriquée).",
    },
  },
  create(context) {
    return {
      Program(program) {
        if (!hasUseServerDirective(program)) return;
        const functions = topLevelFunctions(program);
        const allowed = new Set(context.options[0]?.allow ?? []);
        const check = (fn, name, reportNode) => {
          if (allowed.has(name)) return;
          if (isFunction(fn) && !callsAuth(fn)) context.report({ node: reportNode, messageId: 'missing', data: { name } });
        };

        for (const statement of program.body) {
          if (statement.type === 'ExportNamedDeclaration') {
            const { declaration } = statement;
            if (declaration?.type === 'FunctionDeclaration') check(declaration, declaration.id.name, declaration);
            if (declaration?.type === 'VariableDeclaration') {
              for (const d of declaration.declarations) {
                if (d.id.type === 'Identifier') check(d.init, d.id.name, d);
              }
            }
            // `export { f, g as h }` (sans `from` : un réexport est vérifié dans son propre fichier).
            if (!statement.source) {
              for (const specifier of statement.specifiers) {
                if (specifier.local.type !== 'Identifier') continue;
                const exported = specifier.exported.type === 'Identifier' ? specifier.exported.name : String(specifier.exported.value);
                check(functions.get(specifier.local.name), exported, specifier);
              }
            }
          }
          if (statement.type === 'ExportDefaultDeclaration') {
            const { declaration } = statement;
            const fn = declaration.type === 'Identifier' ? functions.get(declaration.name) : declaration;
            check(fn, 'default', declaration);
          }
        }
      },
    };
  },
};

export default rule;
