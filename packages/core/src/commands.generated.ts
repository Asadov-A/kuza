// This file is generated from commands.json. Do not edit it by hand.
// To update it, edit commands.json and run "npm run generate".

export interface CommandsDataShape {
  categories: Array<{ id: string; title: string; titleEn: string }>;
  keywords: Array<{ name: string; description: string; example: string }>;
  structures: Array<{
    name: string;
    syntax: string;
    description: string;
    example: string;
    snippet: string;
  }>;
  commands: Array<{
    id: string;
    name: string;
    aliases: string[];
    category: string;
    args: "none" | "single" | "list" | "block";
    min?: number;
    max?: number;
    params: string[];
    description: string;
    example: string;
    codegen: string;
    returns?: string;
  }>;
}

export const COMMANDS_DATA: CommandsDataShape = {
  "categories": [
    {
      "id": "output",
      "title": "Output",
      "titleEn": "Output"
    },
    {
      "id": "types",
      "title": "Types",
      "titleEn": "Types"
    },
    {
      "id": "math",
      "title": "Math",
      "titleEn": "Math"
    },
    {
      "id": "strings",
      "title": "Strings",
      "titleEn": "Strings"
    },
    {
      "id": "arrays",
      "title": "Arrays",
      "titleEn": "Arrays"
    },
    {
      "id": "objects",
      "title": "Objects",
      "titleEn": "Objects"
    },
    {
      "id": "time",
      "title": "Time",
      "titleEn": "Time"
    },
    {
      "id": "input",
      "title": "Input",
      "titleEn": "Input"
    },
    {
      "id": "files",
      "title": "Files",
      "titleEn": "Files"
    },
    {
      "id": "http",
      "title": "HTTP",
      "titleEn": "HTTP"
    },
    {
      "id": "dom",
      "title": "DOM",
      "titleEn": "DOM"
    },
    {
      "id": "utils",
      "title": "Utils",
      "titleEn": "Utils"
    },
    {
      "id": "tables",
      "title": "Tables",
      "titleEn": "Tables"
    },
    {
      "id": "site",
      "title": "Site",
      "titleEn": "Site"
    },
    {
      "id": "storage",
      "title": "Storage",
      "titleEn": "Storage"
    },
    {
      "id": "server",
      "title": "Server",
      "titleEn": "Server"
    },
    {
      "id": "integration",
      "title": "Integration",
      "titleEn": "Integration"
    },
    {
      "id": "async",
      "title": "Async",
      "titleEn": "Async"
    }
  ],
  "keywords": [
    {
      "name": "func",
      "description": "Declare a function",
      "example": "func add<a, b> >> [ return a + b; ]"
    },
    {
      "name": "while",
      "description": "Loop while a condition is true",
      "example": "while<n > 0> >> [ :n = n - 1; ]"
    },
    {
      "name": "for",
      "description": "Counter-based loop",
      "example": "for<i = 0; i < 5; i++> >> [ log >> i; ]"
    },
    {
      "name": "foreach",
      "description": "Iterate over an array",
      "example": "foreach<item : items> >> [ log >> item; ]"
    },
    {
      "name": "try",
      "description": "Try running a block",
      "example": "try >> [ throw >> \"oops\"; ] catch<e> >> [ log >> e.message; ]"
    },
    {
      "name": "catch",
      "description": "Catch an error from try",
      "example": "catch<e> >> [ log >> e.message; ]"
    },
    {
      "name": "return",
      "description": "Return a value from a function",
      "example": "return a + b;"
    },
    {
      "name": "break",
      "description": "Exit a loop",
      "example": "break;"
    },
    {
      "name": "continue",
      "description": "Skip to the next iteration",
      "example": "continue;"
    },
    {
      "name": "throw",
      "description": "Throw an error",
      "example": "throw >> \"something broke\";"
    },
    {
      "name": "and",
      "description": "Logical AND",
      "example": "?a > 0 and b > 0 >> [ ]"
    },
    {
      "name": "or",
      "description": "Logical OR",
      "example": "?a > 0 or b > 0 >> [ ]"
    },
    {
      "name": "not",
      "description": "Logical NOT",
      "example": "?not ready >> [ ]"
    },
    {
      "name": "true",
      "description": "Boolean true",
      "example": ":flag = true;"
    },
    {
      "name": "false",
      "description": "Boolean false",
      "example": ":flag = false;"
    },
    {
      "name": "null",
      "description": "A null value",
      "example": ":x = null;"
    },
    {
      "name": "select",
      "description": "Query a table: columns, where, order by, limit",
      "example": ":adults = select name, age from users where age >= 18 order by age desc;"
    },
    {
      "name": "update",
      "description": "Modify rows in a table",
      "example": "update users set age = 18 where id = 1;"
    },
    {
      "name": "delete",
      "description": "Delete rows from a table",
      "example": "delete from users where age < 18;"
    },
    {
      "name": "view",
      "description": "Screen: a function that draws the page and re-runs when its variables change",
      "example": "view App<> >> [ heading >> \"Hello\"; render; ];"
    }
  ],
  "structures": [
    {
      "name": "var",
      "syntax": ":name = value;",
      "description": "Declare a variable. Inside a function or loop, using \":name = ...\" again for an existing variable becomes an assignment.",
      "example": ":age = 17;\n:name = \"Alex\";",
      "snippet": ":${1:name} = ${2:value};$0"
    },
    {
      "name": "func",
      "syntax": "func name<a, b> >> [ ... ]",
      "description": "Declare a function with parameters.",
      "example": "func greet<name> >> [\n  log >> `Hello, ${name}!`;\n]",
      "snippet": "func ${1:name}<${2:params}> >> [\n\t$0\n]"
    },
    {
      "name": "if",
      "syntax": "?cond >> [ ... ] || ?cond2 >> [ ... ] || [ ... ]",
      "description": "Condition: \"?\" means if, \"||\" means else if / else.",
      "example": "?age >= 18 >> [\n  log >> \"adult\";\n] || [\n  log >> \"child\";\n]",
      "snippet": "?${1:condition} >> [\n\t$0\n] || [\n\t\n]"
    },
    {
      "name": "while",
      "syntax": "while<cond> >> [ ... ]",
      "description": "A loop that repeats while a condition is true.",
      "example": ":n = 3;\nwhile<n > 0> >> [\n  log >> n;\n  :n = n - 1;\n]",
      "snippet": "while<${1:condition}> >> [\n\t$0\n]"
    },
    {
      "name": "for",
      "syntax": "for<init; cond; step> >> [ ... ]",
      "description": "A counter-based loop.",
      "example": "for<i = 0; i < 5; i++> >> [\n  log >> i;\n]",
      "snippet": "for<${1:i} = 0; ${1:i} < ${2:10}; ${1:i}++> >> [\n\t$0\n]"
    },
    {
      "name": "foreach",
      "syntax": "foreach<item : array> >> [ ... ]",
      "description": "Iterate over every element of an array.",
      "example": "foreach<n : [1, 2, 3]> >> [\n  log >> n;\n]",
      "snippet": "foreach<${1:item} : ${2:array}> >> [\n\t$0\n]"
    },
    {
      "name": "try",
      "syntax": "try >> [ ... ] catch<e> >> [ ... ]",
      "description": "Catch an error and handle it.",
      "example": "try >> [\n  throw >> \"oops\";\n]\ncatch<e> >> [\n  err >> e.message;\n]",
      "snippet": "try >> [\n\t$0\n] catch<${1:e}> >> [\n\t\n]"
    },
    {
      "name": "table",
      "syntax": ":users = table<id, name, age>;",
      "description": "Create a table with columns. Add a row with users.add<...>. This is in-memory data, not a SQL database.",
      "example": ":users = table<id, name, age>;\nusers.add<1, \"Anya\", 17>;\nusers.add<2, \"Boris\", 22>;",
      "snippet": ":${1:users} = table<${2:id, name}>;\n${1:users}.add<${3:1, \"Ava\"}>;$0"
    },
    {
      "name": "select",
      "syntax": "select columns from table where condition order by column desc limit N",
      "description": "Query a table: choose columns, filter, sort and limit. Columns are read as variables.",
      "example": "select name, age from users where age >= 18 order by age desc;\nselect * from users limit 10;",
      "snippet": "select ${1:*} from ${2:users} where ${3:age >= 18};$0"
    },
    {
      "name": "update",
      "syntax": "update table set column = value where condition;",
      "description": "Change table rows that match a condition. Values can reference columns: age = age + 1.",
      "example": "update users set age = 18 where id = 1;",
      "snippet": "update ${1:users} set ${2:age} = ${3:18} where ${4:id = 1};$0"
    },
    {
      "name": "delete",
      "syntax": "delete from table where condition;",
      "description": "Delete table rows that match a condition.",
      "example": "delete from users where age < 18;",
      "snippet": "delete from ${1:users} where ${2:age < 18};$0"
    },
    {
      "name": "view",
      "syntax": "view Name<> >> [ ... ]",
      "description": "Reactive Kuza screen: called once and again whenever its variables change.",
      "example": ":count = 0;\nview App<> >> [ heading >> \"Count: {count}\"; render; ];",
      "snippet": "view ${1:App}<> >> [\n\t$0\n]"
    },
    {
      "name": "insert",
      "syntax": "insert into users values <1, \"Ava\", 30>;",
      "description": "Insert a row into a table. Values follow the column order from table<...>; an object is also accepted: insert into users <{ id: 1, name: \"Ava\" }>.",
      "example": ":users = table<id, name>;\ninsert into users values <1, \"Ava\">;\ninsert into users values <2, \"Ben\">;\nlog >> select name from users where id = 2;",
      "snippet": "insert into ${1:users} values <${2:1, \"Ava\"}>;$0"
    },
    {
      "name": "use",
      "syntax": "use \"lodash\";\nuse math;\nuse \"./helpers.kuza\";",
      "description": "Load a module: a built-in (math, time, random, text, json), a local file (quoted path) or an npm package (quoted name). Packages load through import, so browsers need an import map or a bundler.",
      "example": "use \"lodash\";\nlog >> lodash.chunk<[1, 2, 3], 2>;",
      "snippet": "use \"${1:lodash}\";$0"
    }
  ],
  "commands": [
    {
      "id": "log",
      "name": "log",
      "aliases": [
        "print",
        "logln"
      ],
      "category": "output",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Print a value to the console",
      "example": "log >> \"Hello, world!\";",
      "codegen": "console.log({0})",
      "returns": "void"
    },
    {
      "id": "warn",
      "name": "warn",
      "aliases": [
        "warning"
      ],
      "category": "output",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Print a warning in yellow",
      "example": "warn >> \"Careful!\";",
      "codegen": "console.warn({0})",
      "returns": "void"
    },
    {
      "id": "err",
      "name": "err",
      "aliases": [
        "logError"
      ],
      "category": "output",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Print an error in red",
      "example": "err >> \"Something went wrong\";",
      "codegen": "console.error({0})",
      "returns": "void"
    },
    {
      "id": "alert",
      "name": "alert",
      "aliases": [
        "notify"
      ],
      "category": "output",
      "args": "single",
      "params": [
        "message"
      ],
      "description": "Show a popup in the browser, or a line in the console in Node.js",
      "example": "alert >> \"Done!\";",
      "codegen": "__kz.alert({0})",
      "returns": "void"
    },
    {
      "id": "clear",
      "name": "clear",
      "aliases": [
        "cls"
      ],
      "category": "output",
      "args": "none",
      "params": [],
      "description": "Clear the console",
      "example": "clear;",
      "codegen": "console.clear()",
      "returns": "void"
    },
    {
      "id": "table",
      "name": "table",
      "aliases": [],
      "category": "output",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Print an array or object as a table",
      "example": "table >> users;",
      "codegen": "console.table({0})",
      "returns": "void"
    },
    {
      "id": "typeof",
      "name": "typeof",
      "aliases": [
        "type"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "The type of a value: number, string, object, boolean...",
      "example": ":t = typeof >> 42;",
      "codegen": "typeof ({0})",
      "returns": "string"
    },
    {
      "id": "new",
      "name": "new",
      "aliases": [],
      "category": "types",
      "args": "single",
      "params": [
        "constructorCall"
      ],
      "description": "Create an instance of a class from an npm package: new >> Database<\":memory:\">;",
      "example": ":db = new >> Date<0>;",
      "codegen": "new {0}",
      "returns": "any"
    },
    {
      "id": "int",
      "name": "int",
      "aliases": [
        "toInt"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Convert a value to an integer",
      "example": ":n = int >> \"42\";",
      "codegen": "parseInt({0}, 10)",
      "returns": "number"
    },
    {
      "id": "float",
      "name": "float",
      "aliases": [
        "toFloat"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Convert a value to a floating-point number",
      "example": ":x = float >> \"3.14\";",
      "codegen": "parseFloat({0})",
      "returns": "number"
    },
    {
      "id": "str",
      "name": "str",
      "aliases": [
        "toStr"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Convert a value to a string",
      "example": ":s = str >> 42;",
      "codegen": "String({0})",
      "returns": "string"
    },
    {
      "id": "bool",
      "name": "bool",
      "aliases": [
        "toBool"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Convert a value to true or false",
      "example": ":ok = bool >> 1;",
      "codegen": "Boolean({0})",
      "returns": "boolean"
    },
    {
      "id": "isNum",
      "name": "isNum",
      "aliases": [
        "isNumber"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Check whether a value is a number",
      "example": "?isNum >> x >> [ log >> \"number\"; ]",
      "codegen": "__kz.isNum({0})",
      "returns": "boolean"
    },
    {
      "id": "isStr",
      "name": "isStr",
      "aliases": [
        "isString"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Check whether a value is a string",
      "example": "?isStr >> x >> [ log >> \"string\"; ]",
      "codegen": "__kz.isStr({0})",
      "returns": "boolean"
    },
    {
      "id": "isArr",
      "name": "isArr",
      "aliases": [
        "isArray"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Check whether a value is an array",
      "example": "?isArr >> items >> [ log >> \"array\"; ]",
      "codegen": "__kz.isArr({0})",
      "returns": "boolean"
    },
    {
      "id": "isObj",
      "name": "isObj",
      "aliases": [
        "isObject"
      ],
      "category": "types",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Check whether a value is an object",
      "example": "?isObj >> user >> [ log >> \"object\"; ]",
      "codegen": "__kz.isObj({0})",
      "returns": "boolean"
    },
    {
      "id": "abs",
      "name": "abs",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Absolute value (without the sign)",
      "example": ":n = abs >> -5;",
      "codegen": "Math.abs({0})",
      "returns": "number"
    },
    {
      "id": "max",
      "name": "max",
      "aliases": [],
      "category": "math",
      "args": "list",
      "min": 1,
      "max": 99,
      "params": [
        "a",
        "b"
      ],
      "description": "The largest of the given numbers",
      "example": ":m = max >> <42, 17>;",
      "codegen": "Math.max({rest})",
      "returns": "number"
    },
    {
      "id": "min",
      "name": "min",
      "aliases": [],
      "category": "math",
      "args": "list",
      "min": 1,
      "max": 99,
      "params": [
        "a",
        "b"
      ],
      "description": "The smallest of the given numbers",
      "example": ":m = min >> <42, 17>;",
      "codegen": "Math.min({rest})",
      "returns": "number"
    },
    {
      "id": "round",
      "name": "round",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Round to the nearest integer",
      "example": ":n = round >> 3.6;",
      "codegen": "Math.round({0})",
      "returns": "number"
    },
    {
      "id": "floor",
      "name": "floor",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Round down",
      "example": ":n = floor >> 3.9;",
      "codegen": "Math.floor({0})",
      "returns": "number"
    },
    {
      "id": "ceil",
      "name": "ceil",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Round up",
      "example": ":n = ceil >> 3.1;",
      "codegen": "Math.ceil({0})",
      "returns": "number"
    },
    {
      "id": "sqrt",
      "name": "sqrt",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Square root",
      "example": ":n = sqrt >> 16;",
      "codegen": "Math.sqrt({0})",
      "returns": "number"
    },
    {
      "id": "pow",
      "name": "pow",
      "aliases": [],
      "category": "math",
      "args": "list",
      "params": [
        "base",
        "exponent"
      ],
      "description": "Raise a number to a power",
      "example": ":n = pow >> <2, 10>;",
      "codegen": "(({0}) ** ({1}))",
      "returns": "number"
    },
    {
      "id": "rand",
      "name": "rand",
      "aliases": [
        "random"
      ],
      "category": "math",
      "args": "single",
      "params": [
        "max"
      ],
      "description": "Random integer from 0 to max-1",
      "example": ":n = rand >> 100;",
      "codegen": "Math.floor(Math.random() * ({0}))",
      "returns": "number"
    },
    {
      "id": "randRange",
      "name": "randRange",
      "aliases": [
        "randBetween"
      ],
      "category": "math",
      "args": "list",
      "params": [
        "from",
        "to"
      ],
      "description": "Random integer from from to to, inclusive",
      "example": ":n = randRange >> <1, 6>;",
      "codegen": "__kz.randRange({rest})",
      "returns": "number"
    },
    {
      "id": "randPick",
      "name": "randPick",
      "aliases": [
        "pick"
      ],
      "category": "math",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Random element from an array",
      "example": ":who = randPick >> [\"Anya\", \"Boris\", \"Vera\"];",
      "codegen": "__kz.randPick({0})",
      "returns": "any"
    },
    {
      "id": "sum",
      "name": "sum",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Sum of the numbers in an array",
      "example": ":total = sum >> [1, 2, 3];",
      "codegen": "__kz.sum({0})",
      "returns": "number"
    },
    {
      "id": "avg",
      "name": "avg",
      "aliases": [
        "average",
        "mean"
      ],
      "category": "math",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Arithmetic mean of an array",
      "example": ":m = avg >> [1, 2, 3, 4];",
      "codegen": "__kz.avg({0})",
      "returns": "number"
    },
    {
      "id": "clamp",
      "name": "clamp",
      "aliases": [],
      "category": "math",
      "args": "list",
      "params": [
        "value",
        "low",
        "high"
      ],
      "description": "Constrain a number to a range",
      "example": ":n = clamp >> <150, 0, 100>;",
      "codegen": "__kz.clamp({rest})",
      "returns": "number"
    },
    {
      "id": "sign",
      "name": "sign",
      "aliases": [],
      "category": "math",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Sign of a number: -1, 0 or 1",
      "example": ":s = sign >> -5;",
      "codegen": "Math.sign({0})",
      "returns": "number"
    },
    {
      "id": "upper",
      "name": "upper",
      "aliases": [
        "uppercase",
        "toUpper"
      ],
      "category": "strings",
      "args": "single",
      "params": [
        "text"
      ],
      "description": "Convert a string to UPPERCASE",
      "example": ":s = upper >> \"hello\";",
      "codegen": "String({0}).toUpperCase()",
      "returns": "string"
    },
    {
      "id": "lower",
      "name": "lower",
      "aliases": [
        "lowercase",
        "toLower"
      ],
      "category": "strings",
      "args": "single",
      "params": [
        "text"
      ],
      "description": "Convert a string to lowercase",
      "example": ":s = lower >> \"HELLO\";",
      "codegen": "String({0}).toLowerCase()",
      "returns": "string"
    },
    {
      "id": "trim",
      "name": "trim",
      "aliases": [],
      "category": "strings",
      "args": "single",
      "params": [
        "text"
      ],
      "description": "Remove whitespace from both ends of a string",
      "example": ":s = trim >> \"  hi  \";",
      "codegen": "String({0}).trim()",
      "returns": "string"
    },
    {
      "id": "len",
      "name": "len",
      "aliases": [
        "length",
        "size"
      ],
      "category": "strings",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Length of a string or array, or the number of keys in an object",
      "example": ":n = len >> \"hello\";",
      "codegen": "__kz.len({0})",
      "returns": "number"
    },
    {
      "id": "split",
      "name": "split",
      "aliases": [],
      "category": "strings",
      "args": "list",
      "params": [
        "text",
        "separator"
      ],
      "description": "Split a string into an array using a separator",
      "example": ":parts = split >> <\"a,b,c\", \",\">;",
      "codegen": "String({0}).split({1})",
      "returns": "array"
    },
    {
      "id": "join",
      "name": "join",
      "aliases": [],
      "category": "strings",
      "args": "list",
      "params": [
        "array",
        "separator"
      ],
      "description": "Join an array into a string using a separator",
      "example": ":s = join >> <[\"a\", \"b\"], \" | \">;",
      "codegen": "__kz.join({0}, {1})",
      "returns": "string"
    },
    {
      "id": "replace",
      "name": "replace",
      "aliases": [
        "replaceAll"
      ],
      "category": "strings",
      "args": "list",
      "params": [
        "text",
        "search",
        "replacement"
      ],
      "description": "Replace every occurrence of a substring",
      "example": ":s = replace >> <\"a-b-c\", \"-\", \"+\">;",
      "codegen": "__kz.replaceAll({0}, {1}, {2})",
      "returns": "string"
    },
    {
      "id": "contains",
      "name": "contains",
      "aliases": [
        "includes",
        "has"
      ],
      "category": "strings",
      "args": "list",
      "params": [
        "value",
        "item"
      ],
      "description": "Check whether a substring or element is present",
      "example": "?contains >> <greeting, \"hello\"> >> [ log >> \"found\"; ]",
      "codegen": "__kz.contains({0}, {1})",
      "returns": "boolean"
    },
    {
      "id": "startsWith",
      "name": "startsWith",
      "aliases": [
        "beginsWith"
      ],
      "category": "strings",
      "args": "list",
      "params": [
        "text",
        "prefix"
      ],
      "description": "Check whether a string starts with a substring",
      "example": "?startsWith >> <url, \"https\"> >> [ log >> \"https\"; ]",
      "codegen": "String({0}).startsWith({1})",
      "returns": "boolean"
    },
    {
      "id": "endsWith",
      "name": "endsWith",
      "aliases": [],
      "category": "strings",
      "args": "list",
      "params": [
        "text",
        "suffix"
      ],
      "description": "Check whether a string ends with a substring",
      "example": "?endsWith >> <file, \".kuza\"> >> [ log >> \"our file\"; ]",
      "codegen": "String({0}).endsWith({1})",
      "returns": "boolean"
    },
    {
      "id": "indexOf",
      "name": "indexOf",
      "aliases": [
        "findIndex"
      ],
      "category": "strings",
      "args": "list",
      "params": [
        "value",
        "item"
      ],
      "description": "Position of a substring or element, or -1 if not found",
      "example": ":i = indexOf >> <items, 42>;",
      "codegen": "__kz.indexOf({0}, {1})",
      "returns": "number"
    },
    {
      "id": "slice",
      "name": "slice",
      "aliases": [
        "substr"
      ],
      "category": "strings",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "value",
        "start",
        "end"
      ],
      "description": "Take part of a string or array",
      "example": ":s = slice >> <\"Kuza language\", 0, 4>;",
      "codegen": "__kz.slice({rest})",
      "returns": "any"
    },
    {
      "id": "repeat",
      "name": "repeat",
      "aliases": [],
      "category": "strings",
      "args": "list",
      "params": [
        "text",
        "times"
      ],
      "description": "Repeat a string several times",
      "example": ":line = repeat >> <\"-\", 20>;",
      "codegen": "String({0}).repeat({1})",
      "returns": "string"
    },
    {
      "id": "charAt",
      "name": "charAt",
      "aliases": [
        "char"
      ],
      "category": "strings",
      "args": "list",
      "params": [
        "text",
        "index"
      ],
      "description": "Character at a given position",
      "example": ":c = charAt >> <\"Kuza\", 0>;",
      "codegen": "String({0}).charAt({1})",
      "returns": "string"
    },
    {
      "id": "padLeft",
      "name": "padLeft",
      "aliases": [
        "padStart"
      ],
      "category": "strings",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "text",
        "length",
        "fill"
      ],
      "description": "Pad a string on the left to a given length",
      "example": ":s = padLeft >> <\"7\", 3, \"0\">;",
      "codegen": "__kz.padLeft({rest})",
      "returns": "string"
    },
    {
      "id": "padRight",
      "name": "padRight",
      "aliases": [
        "padEnd"
      ],
      "category": "strings",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "text",
        "length",
        "fill"
      ],
      "description": "Pad a string on the right to a given length",
      "example": ":s = padRight >> <\"7\", 3, \".\">;",
      "codegen": "__kz.padRight({rest})",
      "returns": "string"
    },
    {
      "id": "words",
      "name": "words",
      "aliases": [],
      "category": "strings",
      "args": "single",
      "params": [
        "text"
      ],
      "description": "Split a string into words on whitespace",
      "example": ":w = words >> \"I am learning kuza\";",
      "codegen": "__kz.words({0})",
      "returns": "array"
    },
    {
      "id": "capitalize",
      "name": "capitalize",
      "aliases": [],
      "category": "strings",
      "args": "single",
      "params": [
        "text"
      ],
      "description": "Capitalize the first letter",
      "example": ":s = capitalize >> \"kuza\";",
      "codegen": "__kz.capitalize({0})",
      "returns": "string"
    },
    {
      "id": "push",
      "name": "push",
      "aliases": [
        "add"
      ],
      "category": "arrays",
      "args": "list",
      "params": [
        "array",
        "value"
      ],
      "description": "Append an element to the end of an array",
      "example": "push >> <items, 42>;",
      "codegen": "({0}).push({1})",
      "returns": "number"
    },
    {
      "id": "pop",
      "name": "pop",
      "aliases": [],
      "category": "arrays",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Remove and return the last element of an array",
      "example": ":last = pop >> items;",
      "codegen": "({0}).pop()",
      "returns": "any"
    },
    {
      "id": "shift",
      "name": "shift",
      "aliases": [],
      "category": "arrays",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Remove and return the first element of an array",
      "example": ":first = shift >> items;",
      "codegen": "({0}).shift()",
      "returns": "any"
    },
    {
      "id": "unshift",
      "name": "unshift",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "params": [
        "array",
        "value"
      ],
      "description": "Prepend an element to the beginning of an array",
      "example": "unshift >> <items, 0>;",
      "codegen": "({0}).unshift({1})",
      "returns": "number"
    },
    {
      "id": "filter",
      "name": "filter",
      "aliases": [
        "where"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "check"
      ],
      "description": "Keep elements for which the check returns true",
      "example": ":adults = filter >> <users, (u) -> u.age >= 18>;",
      "codegen": "{0}.filter({1})",
      "returns": "array"
    },
    {
      "id": "map",
      "name": "map",
      "aliases": [
        "transform"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "change"
      ],
      "description": "Transform every element of an array with a function",
      "example": ":squares = map >> <items, (x) -> x * x>;",
      "codegen": "{0}.map({1})",
      "returns": "array"
    },
    {
      "id": "find",
      "name": "find",
      "aliases": [
        "firstMatch"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "check"
      ],
      "description": "Find the first element that passes the check",
      "example": ":adult = find >> <users, (u) -> u.age >= 18>;",
      "codegen": "{0}.find({1})"
    },
    {
      "id": "each",
      "name": "each",
      "aliases": [
        "forEach"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "action"
      ],
      "description": "Run an action for every element",
      "example": "each >> <items, (x) -> log >> x>;",
      "codegen": "{0}.forEach({1})"
    },
    {
      "id": "sort",
      "name": "sort",
      "aliases": [
        "sorted"
      ],
      "category": "arrays",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "array",
        "key"
      ],
      "description": "Sort an array (returns a copy)",
      "example": ":sorted = sort >> [3, 1, 2];",
      "codegen": "__kz.sort({rest})",
      "returns": "array"
    },
    {
      "id": "reverse",
      "name": "reverse",
      "aliases": [
        "reversed"
      ],
      "category": "arrays",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Reverse an array or string (returns a copy)",
      "example": ":r = reverse >> [1, 2, 3];",
      "codegen": "__kz.reverse({0})",
      "returns": "any"
    },
    {
      "id": "unique",
      "name": "unique",
      "aliases": [
        "uniq"
      ],
      "category": "arrays",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Remove duplicate elements",
      "example": ":u = unique >> [1, 1, 2, 3, 3];",
      "codegen": "__kz.unique({0})",
      "returns": "array"
    },
    {
      "id": "removeAt",
      "name": "removeAt",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "params": [
        "array",
        "index"
      ],
      "description": "Remove an element at a position (returns a copy)",
      "example": ":r = removeAt >> <items, 0>;",
      "codegen": "__kz.removeAt({rest})",
      "returns": "array"
    },
    {
      "id": "count",
      "name": "count",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "params": [
        "array",
        "value"
      ],
      "description": "How many times a value appears in an array",
      "example": ":n = count >> <[1, 2, 1], 1>;",
      "codegen": "__kz.count({rest})",
      "returns": "number"
    },
    {
      "id": "flatten",
      "name": "flatten",
      "aliases": [
        "flat"
      ],
      "category": "arrays",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "Flatten nested arrays by one level",
      "example": ":f = flatten >> [[1, 2], [3]];",
      "codegen": "__kz.flatten({0})",
      "returns": "array"
    },
    {
      "id": "keys",
      "name": "keys",
      "aliases": [],
      "category": "objects",
      "args": "single",
      "params": [
        "object"
      ],
      "description": "List of an object's keys",
      "example": ":k = keys >> user;",
      "codegen": "Object.keys({0})",
      "returns": "array"
    },
    {
      "id": "values",
      "name": "values",
      "aliases": [],
      "category": "objects",
      "args": "single",
      "params": [
        "object"
      ],
      "description": "List of an object's values",
      "example": ":v = values >> user;",
      "codegen": "Object.values({0})",
      "returns": "array"
    },
    {
      "id": "hasKey",
      "name": "hasKey",
      "aliases": [
        "hasOwn"
      ],
      "category": "objects",
      "args": "list",
      "params": [
        "object",
        "key"
      ],
      "description": "Check whether an object has a key",
      "example": "?hasKey >> <user, \"name\"> >> [ log >> user.name; ]",
      "codegen": "__kz.hasKey({rest})",
      "returns": "boolean"
    },
    {
      "id": "merge",
      "name": "merge",
      "aliases": [
        "assign"
      ],
      "category": "objects",
      "args": "list",
      "params": [
        "a",
        "b"
      ],
      "description": "Merge two objects into a new one",
      "example": ":all = merge >> <base, extra>;",
      "codegen": "Object.assign({}, {0}, {1})",
      "returns": "object"
    },
    {
      "id": "jsonParse",
      "name": "jsonParse",
      "aliases": [
        "fromJson"
      ],
      "category": "objects",
      "args": "single",
      "params": [
        "text"
      ],
      "description": "JSON string → object",
      "example": ":user = jsonParse >> \"{\\\"name\\\":\\\"Anya\\\"}\";",
      "codegen": "JSON.parse({0})",
      "returns": "any"
    },
    {
      "id": "jsonStringify",
      "name": "jsonStringify",
      "aliases": [
        "toJson"
      ],
      "category": "objects",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Object → pretty-printed JSON string",
      "example": ":text = jsonStringify >> user;",
      "codegen": "JSON.stringify({0}, null, 2)",
      "returns": "string"
    },
    {
      "id": "now",
      "name": "now",
      "aliases": [
        "timestamp"
      ],
      "category": "time",
      "args": "none",
      "params": [],
      "description": "Current time in milliseconds",
      "example": ":t = now;",
      "codegen": "Date.now()",
      "returns": "number"
    },
    {
      "id": "today",
      "name": "today",
      "aliases": [],
      "category": "time",
      "args": "none",
      "params": [],
      "description": "Today's date in 2026-11-21 format",
      "example": "log >> today;",
      "codegen": "new Date().toISOString().slice(0, 10)",
      "returns": "string"
    },
    {
      "id": "date",
      "name": "date",
      "aliases": [
        "formatDate"
      ],
      "category": "time",
      "args": "list",
      "min": 0,
      "max": 1,
      "params": [
        "value"
      ],
      "description": "The date in local format",
      "example": ":d = date;",
      "codegen": "__kz.formatDate({rest})",
      "returns": "string"
    },
    {
      "id": "year",
      "name": "year",
      "aliases": [],
      "category": "time",
      "args": "none",
      "params": [],
      "description": "Current year",
      "example": "log >> year;",
      "codegen": "new Date().getFullYear()",
      "returns": "number"
    },
    {
      "id": "month",
      "name": "month",
      "aliases": [],
      "category": "time",
      "args": "none",
      "params": [],
      "description": "Current month (1-12)",
      "example": "log >> month;",
      "codegen": "(new Date().getMonth() + 1)",
      "returns": "number"
    },
    {
      "id": "day",
      "name": "day",
      "aliases": [],
      "category": "time",
      "args": "none",
      "params": [],
      "description": "Current day of the month",
      "example": "log >> day;",
      "codegen": "new Date().getDate()",
      "returns": "number"
    },
    {
      "id": "wait",
      "name": "wait",
      "aliases": [
        "sleep"
      ],
      "category": "time",
      "args": "single",
      "params": [
        "ms"
      ],
      "description": "Wait for the given number of milliseconds",
      "example": "wait >> 1000;",
      "codegen": "await __kz.sleep({0})",
      "returns": "void"
    },
    {
      "id": "prompt",
      "name": "prompt",
      "aliases": [
        "ask",
        "input"
      ],
      "category": "input",
      "args": "single",
      "params": [
        "message"
      ],
      "description": "Ask the user for text",
      "example": ":name = prompt >> \"What is your name?\";",
      "codegen": "await __kz.prompt({0})",
      "returns": "string"
    },
    {
      "id": "confirm",
      "name": "confirm",
      "aliases": [
        "yesno"
      ],
      "category": "input",
      "args": "single",
      "params": [
        "message"
      ],
      "description": "Ask a yes/no question",
      "example": ":ok = confirm >> \"Continue?\";",
      "codegen": "await __kz.confirm({0})",
      "returns": "boolean"
    },
    {
      "id": "readFile",
      "name": "readFile",
      "aliases": [
        "read"
      ],
      "category": "files",
      "args": "single",
      "params": [
        "path"
      ],
      "description": "Read a text file (Node.js only)",
      "example": ":text = readFile >> \"data.txt\";",
      "codegen": "await __kz.readFile({0})",
      "returns": "string"
    },
    {
      "id": "writeFile",
      "name": "writeFile",
      "aliases": [
        "write"
      ],
      "category": "files",
      "args": "list",
      "params": [
        "path",
        "text"
      ],
      "description": "Write text to a file, overwriting it (Node.js only)",
      "example": "writeFile >> <\"out.txt\", \"hello\">;",
      "codegen": "await __kz.writeFile({rest})",
      "returns": "void"
    },
    {
      "id": "appendFile",
      "name": "appendFile",
      "aliases": [
        "append"
      ],
      "category": "files",
      "args": "list",
      "params": [
        "path",
        "text"
      ],
      "description": "Append text to the end of a file (Node.js only)",
      "example": "appendFile >> <\"log.txt\", \"another line\">;",
      "codegen": "await __kz.appendFile({rest})",
      "returns": "void"
    },
    {
      "id": "exists",
      "name": "exists",
      "aliases": [
        "fileExists"
      ],
      "category": "files",
      "args": "single",
      "params": [
        "path"
      ],
      "description": "Check whether a file or folder exists (Node.js only)",
      "example": "?exists >> \"data.txt\" >> [ log >> readFile >> \"data.txt\"; ]",
      "codegen": "await __kz.exists({0})",
      "returns": "boolean"
    },
    {
      "id": "listDir",
      "name": "listDir",
      "aliases": [
        "ls"
      ],
      "category": "files",
      "args": "single",
      "params": [
        "path"
      ],
      "description": "List files in a folder (Node.js only)",
      "example": "log >> listDir >> \".\";",
      "codegen": "await __kz.listDir({0})",
      "returns": "array"
    },
    {
      "id": "removeFile",
      "name": "removeFile",
      "aliases": [
        "deleteFile"
      ],
      "category": "files",
      "args": "single",
      "params": [
        "path"
      ],
      "description": "Delete a file (Node.js only, use with care!)",
      "example": "removeFile >> \"temp.txt\";",
      "codegen": "await __kz.removeFile({0})",
      "returns": "void"
    },
    {
      "id": "httpGet",
      "name": "httpGet",
      "aliases": [
        "get"
      ],
      "category": "http",
      "args": "single",
      "params": [
        "url"
      ],
      "description": "Make a GET request and return the response text",
      "example": ":html = httpGet >> \"https://example.com\";",
      "codegen": "await __kz.httpGet({0})",
      "returns": "string"
    },
    {
      "id": "httpJson",
      "name": "httpJson",
      "aliases": [
        "getJson"
      ],
      "category": "http",
      "args": "single",
      "params": [
        "url"
      ],
      "description": "Make a GET request and return the parsed JSON",
      "example": ":data = httpJson >> \"https://api.github.com\";",
      "codegen": "await __kz.httpJson({0})",
      "returns": "any"
    },
    {
      "id": "httpPost",
      "name": "httpPost",
      "aliases": [
        "post"
      ],
      "category": "http",
      "args": "list",
      "params": [
        "url",
        "body"
      ],
      "description": "Make a POST request with a body and return the response text",
      "example": ":res = httpPost >> <url, jsonStringify >> payload>;",
      "codegen": "await __kz.httpPost({rest})",
      "returns": "string"
    },
    {
      "id": "domGet",
      "name": "domGet",
      "aliases": [],
      "category": "dom",
      "args": "single",
      "params": [
        "selector"
      ],
      "description": "Find an element by CSS selector (browser)",
      "example": ":title = domGet >> \"h1\";",
      "codegen": "__kz.domGet({0})",
      "returns": "element"
    },
    {
      "id": "domText",
      "name": "domText",
      "aliases": [
        "text"
      ],
      "category": "dom",
      "args": "list",
      "params": [
        "selector",
        "text"
      ],
      "description": "Set an element's text (browser)",
      "example": "domText >> <\"h1\", \"Hello!\">;",
      "codegen": "__kz.domText({rest})",
      "returns": "void"
    },
    {
      "id": "domHtml",
      "name": "domHtml",
      "aliases": [
        "html"
      ],
      "category": "dom",
      "args": "list",
      "params": [
        "selector",
        "html"
      ],
      "description": "Set the HTML inside an element (browser)",
      "example": "domHtml >> <\"#app\", \"<b>Hello</b>\">;",
      "codegen": "__kz.domHtml({rest})",
      "returns": "void"
    },
    {
      "id": "domStyle",
      "name": "domStyle",
      "aliases": [
        "css"
      ],
      "category": "dom",
      "args": "list",
      "params": [
        "selector",
        "property",
        "value"
      ],
      "description": "Change a CSS property of an element (browser)",
      "example": "domStyle >> <\"h1\", \"color\", \"tomato\">;",
      "codegen": "__kz.domStyle({rest})",
      "returns": "void"
    },
    {
      "id": "domOn",
      "name": "domOn",
      "aliases": [
        "on"
      ],
      "category": "dom",
      "args": "list",
      "params": [
        "selector",
        "event",
        "handler"
      ],
      "description": "Subscribe to an element's event (browser)",
      "example": "domOn >> <\"#btn\", \"click\", onClick>;",
      "codegen": "__kz.domOn({rest})",
      "returns": "void"
    },
    {
      "id": "domAdd",
      "name": "domAdd",
      "aliases": [
        "domAppend"
      ],
      "category": "dom",
      "args": "list",
      "params": [
        "selector",
        "html"
      ],
      "description": "Append HTML to the end of an element (browser)",
      "example": "domAdd >> <\"#list\", \"<li>new</li>\">;",
      "codegen": "__kz.domAdd({rest})",
      "returns": "void"
    },
    {
      "id": "domValue",
      "name": "domValue",
      "aliases": [
        "value"
      ],
      "category": "dom",
      "args": "list",
      "params": [
        "selector",
        "value"
      ],
      "description": "Read or write an input field's value (browser)",
      "example": ":text = domValue >> <\"#name\", null>;",
      "codegen": "__kz.domValue({rest})",
      "returns": "any"
    },
    {
      "id": "error",
      "name": "error",
      "aliases": [
        "newError"
      ],
      "category": "utils",
      "args": "single",
      "params": [
        "message"
      ],
      "description": "Create an error object",
      "example": ":e = error >> \"message\";",
      "codegen": "new Error({0})",
      "returns": "error"
    },
    {
      "id": "assert",
      "name": "assert",
      "aliases": [
        "expect"
      ],
      "category": "utils",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "condition",
        "message"
      ],
      "description": "Throw an error if a condition is false",
      "example": "assert >> <age >= 18, \"must be 18+\">;",
      "codegen": "__kz.assert({rest})",
      "returns": "void"
    },
    {
      "id": "uuid",
      "name": "uuid",
      "aliases": [
        "id"
      ],
      "category": "utils",
      "args": "none",
      "params": [],
      "description": "A random unique identifier",
      "example": ":id = uuid;",
      "codegen": "__kz.uuid()",
      "returns": "string"
    },
    {
      "id": "clone",
      "name": "clone",
      "aliases": [
        "copy",
        "deepCopy"
      ],
      "category": "utils",
      "args": "single",
      "params": [
        "value"
      ],
      "description": "Deep-copy an array or object",
      "example": ":copy = clone >> items;",
      "codegen": "__kz.clone({0})",
      "returns": "any"
    },
    {
      "id": "env",
      "name": "env",
      "aliases": [
        "getEnv"
      ],
      "category": "utils",
      "args": "single",
      "params": [
        "name"
      ],
      "description": "Read an environment variable (Node.js)",
      "example": ":key = env >> \"KUZA_API_KEY\";",
      "codegen": "__kz.env({0})",
      "returns": "string"
    },
    {
      "id": "args",
      "name": "args",
      "aliases": [
        "cliArgs"
      ],
      "category": "utils",
      "args": "none",
      "params": [],
      "description": "Command-line arguments",
      "example": "log >> args;",
      "codegen": "__kz.argv()",
      "returns": "array"
    },
    {
      "id": "tableFrom",
      "name": "tableFrom",
      "aliases": [
        "fromRows",
        "rowsToTable"
      ],
      "category": "tables",
      "args": "single",
      "params": [
        "rows"
      ],
      "description": "Turn an array of objects into a table",
      "example": ":users = tableFrom >> data;",
      "codegen": "__kz.tableFrom({0})",
      "returns": "array"
    },
    {
      "id": "tableSave",
      "name": "tableSave",
      "aliases": [
        "saveTable"
      ],
      "category": "tables",
      "args": "list",
      "params": [
        "table",
        "path"
      ],
      "description": "Save a table to a JSON file (Node.js only)",
      "example": "tableSave >> <users, \"users.json\">;",
      "codegen": "await __kz.tableSave({0}, {1})",
      "returns": "number"
    },
    {
      "id": "tableLoad",
      "name": "tableLoad",
      "aliases": [
        "loadTable"
      ],
      "category": "tables",
      "args": "single",
      "params": [
        "path"
      ],
      "description": "Load a table from a JSON file (Node.js only)",
      "example": ":users = tableLoad >> \"users.json\";",
      "codegen": "await __kz.tableLoad({0})",
      "returns": "array"
    },
    {
      "id": "page",
      "name": "page",
      "aliases": [],
      "category": "site",
      "args": "single",
      "params": [
        "title"
      ],
      "description": "Start a page: reset the content and set the tab title",
      "example": "page >> \"My site\";",
      "codegen": "__kz.sitePage({0})",
      "returns": "void"
    },
    {
      "id": "heading",
      "name": "heading",
      "aliases": [],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "text",
        "className"
      ],
      "description": "A large page heading",
      "example": "heading >> \"Hello!\";",
      "codegen": "__kz.siteHeading({rest})",
      "returns": "void"
    },
    {
      "id": "para",
      "name": "para",
      "aliases": [],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "text",
        "className"
      ],
      "description": "A paragraph of text",
      "example": "para >> \"My first site with Kuza.\";",
      "codegen": "__kz.sitePara({rest})",
      "returns": "void"
    },
    {
      "id": "button",
      "name": "button",
      "aliases": [],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 3,
      "params": [
        "text",
        "handler",
        "className"
      ],
      "description": "A button; the second argument is a handler, the third is a Tailwind class list",
      "example": "button<\"Click me\", onClick>;",
      "codegen": "__kz.siteButton({rest})",
      "returns": "void"
    },
    {
      "id": "field",
      "name": "field",
      "aliases": [],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "placeholder",
        "name"
      ],
      "description": "An input field; the name is needed to read its value with fieldValue",
      "example": "field<\"Your name\", \"name\">;",
      "codegen": "__kz.siteField({rest})",
      "returns": "void"
    },
    {
      "id": "fieldValue",
      "name": "fieldValue",
      "aliases": [],
      "category": "site",
      "args": "single",
      "params": [
        "name"
      ],
      "description": "Read what the user entered into the field with this name",
      "example": "log >> fieldValue >> \"name\";",
      "codegen": "__kz.siteValue({0})",
      "returns": "string"
    },
    {
      "id": "list",
      "name": "list",
      "aliases": [],
      "category": "site",
      "args": "single",
      "params": [
        "items"
      ],
      "description": "A list: each array element becomes an item",
      "example": "list >> [\"First\", \"Second\"];",
      "codegen": "__kz.siteList({0})",
      "returns": "void"
    },
    {
      "id": "link",
      "name": "link",
      "aliases": [],
      "category": "site",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "text",
        "href",
        "className"
      ],
      "description": "A link; the third argument is a Tailwind class list",
      "example": "link<\"Documentation\", \"https://example.com\">;",
      "codegen": "__kz.siteLink({rest})",
      "returns": "void"
    },
    {
      "id": "image",
      "name": "image",
      "aliases": [],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "src",
        "alt"
      ],
      "description": "An image from a URL",
      "example": "image<\"./logo.png\", \"Logo\">;",
      "codegen": "__kz.siteImage({rest})",
      "returns": "void"
    },
    {
      "id": "render",
      "name": "render",
      "aliases": [],
      "category": "site",
      "args": "none",
      "params": [],
      "description": "Render everything built by the page commands (browser)",
      "example": "render;",
      "codegen": "__kz.siteRender()",
      "returns": "void"
    },
    {
      "id": "body",
      "name": "body",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A body container; pass Tailwind classes in <>",
      "example": "body<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"body\", {rest})",
      "returns": "void"
    },
    {
      "id": "box",
      "name": "box",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A box container; pass Tailwind classes in <>",
      "example": "box<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"box\", {rest})",
      "returns": "void"
    },
    {
      "id": "row",
      "name": "row",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A row container; pass Tailwind classes in <>",
      "example": "row<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"row\", {rest})",
      "returns": "void"
    },
    {
      "id": "column",
      "name": "column",
      "aliases": [
        "col"
      ],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A column container; pass Tailwind classes in <>",
      "example": "column<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"column\", {rest})",
      "returns": "void"
    },
    {
      "id": "card",
      "name": "card",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A card container; pass Tailwind classes in <>",
      "example": "card<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"card\", {rest})",
      "returns": "void"
    },
    {
      "id": "section",
      "name": "section",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A section container; pass Tailwind classes in <>",
      "example": "section<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"section\", {rest})",
      "returns": "void"
    },
    {
      "id": "nav",
      "name": "nav",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A nav container; pass Tailwind classes in <>",
      "example": "nav<\"flex gap-4\"> >> [ para >> \"Text\"; ];",
      "codegen": "__kz.uiOpen(\"nav\", {rest})",
      "returns": "void"
    },
    {
      "id": "storeGet",
      "name": "storeGet",
      "aliases": [
        "loadData"
      ],
      "category": "storage",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "key",
        "fallback"
      ],
      "description": "Read a value from localStorage (JSON), returning the fallback if it is missing",
      "example": ":name = storeGet >> <\"name\", \"world\">;",
      "codegen": "__kz.storageGet({rest})",
      "returns": "any"
    },
    {
      "id": "storeSet",
      "name": "storeSet",
      "aliases": [
        "saveData"
      ],
      "category": "storage",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "key",
        "value"
      ],
      "description": "Save a value to localStorage and return it",
      "example": "storeSet >> <\"name\", \"Kuza\">;",
      "codegen": "__kz.storageSet({rest})",
      "returns": "any"
    },
    {
      "id": "storeRemove",
      "name": "storeRemove",
      "aliases": [],
      "category": "storage",
      "args": "single",
      "params": [
        "key"
      ],
      "description": "Remove a value from localStorage",
      "example": "storeRemove >> \"name\";",
      "codegen": "__kz.storageRemove({0})",
      "returns": "void"
    },
    {
      "id": "storeClear",
      "name": "storeClear",
      "aliases": [],
      "category": "storage",
      "args": "none",
      "params": [],
      "description": "Clear localStorage for the current site",
      "example": "storeClear;",
      "codegen": "__kz.storageClear()",
      "returns": "void"
    },
    {
      "id": "route",
      "name": "route",
      "aliases": [],
      "category": "server",
      "args": "list",
      "min": 3,
      "max": 3,
      "params": [
        "method",
        "path",
        "handler"
      ],
      "description": "Register an HTTP route; paths support parameters like /users/:id",
      "example": "route >> <\"GET\", \"/users/:id\", showUser>;",
      "codegen": "__kz.serverRoute({0}, {1}, {2})",
      "returns": "void"
    },
    {
      "id": "respond",
      "name": "respond",
      "aliases": [],
      "category": "server",
      "args": "list",
      "min": 1,
      "max": 3,
      "params": [
        "payload",
        "status",
        "headers"
      ],
      "description": "Respond to the current request; objects are automatically converted to JSON",
      "example": "respond >> <{ ok: true }, 200>;",
      "codegen": "__kz.serverRespond({rest})",
      "returns": "any"
    },
    {
      "id": "param",
      "name": "param",
      "aliases": [],
      "category": "server",
      "args": "single",
      "params": [
        "name"
      ],
      "description": "A path parameter from a route like /users/:id",
      "example": ":id = param >> \"id\";",
      "codegen": "__kz.serverParam({0})",
      "returns": "string"
    },
    {
      "id": "query",
      "name": "query",
      "aliases": [
        "queryParam"
      ],
      "category": "server",
      "args": "single",
      "params": [
        "name"
      ],
      "description": "A query-string parameter like ?name=value",
      "example": ":q = query >> \"q\";",
      "codegen": "__kz.serverQuery({0})",
      "returns": "string"
    },
    {
      "id": "requestBody",
      "name": "requestBody",
      "aliases": [
        "bodyData"
      ],
      "category": "server",
      "args": "none",
      "params": [],
      "description": "The current request body: a JSON object or a string",
      "example": ":data = requestBody;",
      "codegen": "__kz.serverBody()",
      "returns": "any"
    },
    {
      "id": "header",
      "name": "header",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "A header of the current request",
      "example": ":agent = header >> \"user-agent\";",
      "codegen": "__kz.uiOpen(\"header\", {rest})",
      "returns": "void"
    },
    {
      "id": "method",
      "name": "method",
      "aliases": [],
      "category": "server",
      "args": "none",
      "params": [],
      "description": "The HTTP method of the current request",
      "example": ":m = method;",
      "codegen": "__kz.serverMethod()",
      "returns": "string"
    },
    {
      "id": "serverPath",
      "name": "serverPath",
      "aliases": [],
      "category": "server",
      "args": "none",
      "params": [],
      "description": "The path of the current request",
      "example": ":p = serverPath;",
      "codegen": "__kz.serverPath()",
      "returns": "string"
    },
    {
      "id": "listen",
      "name": "listen",
      "aliases": [],
      "category": "server",
      "args": "single",
      "params": [
        "port"
      ],
      "description": "Start an HTTP server (Node.js only); used with kuza serve",
      "example": "listen >> 3000;",
      "codegen": "__kz.serverListen({0})",
      "returns": "server"
    },
    {
      "id": "last",
      "name": "last",
      "aliases": [
        "tail"
      ],
      "category": "arrays",
      "args": "single",
      "params": [
        "array"
      ],
      "description": "The last element of an array",
      "example": ":x = last >> [1, 2, 3];",
      "codegen": "({0} || [])[{0}.length - 1]",
      "returns": "any"
    },
    {
      "id": "take",
      "name": "take",
      "aliases": [
        "first"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "n"
      ],
      "description": "The first n elements (returns a copy)",
      "example": ":top3 = take >> <items, 3>;",
      "codegen": "({0} || []).slice(0, {1})",
      "returns": "array"
    },
    {
      "id": "drop",
      "name": "drop",
      "aliases": [
        "skip"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "n"
      ],
      "description": "A copy of the array without the first n elements",
      "example": ":rest = drop >> <items, 2>;",
      "codegen": "({0} || []).slice({1})",
      "returns": "array"
    },
    {
      "id": "chunk",
      "name": "chunk",
      "aliases": [
        "chunks"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "size"
      ],
      "description": "Split an array into groups of `size` elements",
      "example": ":pages = chunk >> <items, 10>;",
      "codegen": "({0} || []).reduce((acc, item, i) => (i % {1} === 0 ? acc.push([item]) : acc[acc.length - 1].push(item), acc), [])",
      "returns": "array"
    },
    {
      "id": "sumOf",
      "name": "sumOf",
      "aliases": [
        "totalOf"
      ],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "getter"
      ],
      "description": "Sum the values returned by a function for each element",
      "example": ":total = sumOf >> <items, (x) -> x.price>;",
      "codegen": "({0} || []).reduce((total, item) => total + Number(({1})(item) || 0), 0)",
      "returns": "number"
    },
    {
      "id": "reduce",
      "name": "reduce",
      "aliases": [
        "fold"
      ],
      "category": "arrays",
      "args": "list",
      "min": 3,
      "max": 3,
      "params": [
        "array",
        "accumulator",
        "initial"
      ],
      "description": "Reduce an array to one value with (acc, item) -> acc",
      "example": ":total = reduce >> <items, (acc, x) -> acc + x, 0>;",
      "codegen": "__kz.reduce({rest})",
      "returns": "any"
    },
    {
      "id": "flatMap",
      "name": "flatMap",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "change"
      ],
      "description": "Map each element and flatten the results into one array",
      "example": ":tags = flatMap >> <posts, (p) -> p.tags>;",
      "codegen": "__kz.flatMap({0}, {1})",
      "returns": "array"
    },
    {
      "id": "partition",
      "name": "partition",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "check"
      ],
      "description": "Split an array into [matching, rest]",
      "example": ":groups = partition >> <users, (u) -> u.active>;",
      "codegen": "__kz.partition({0}, {1})",
      "returns": "array"
    },
    {
      "id": "zip",
      "name": "zip",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "left",
        "right"
      ],
      "description": "Combine two arrays into pairs by index",
      "example": ":pairs = zip >> <names, ages>;",
      "codegen": "__kz.zip({0}, {1})",
      "returns": "array"
    },
    {
      "id": "uniqueBy",
      "name": "uniqueBy",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "array",
        "key"
      ],
      "description": "Remove duplicates using the value returned by a function",
      "example": ":once = uniqueBy >> <users, (u) -> u.email>;",
      "codegen": "__kz.uniqueBy({0}, {1})",
      "returns": "array"
    },
    {
      "id": "union",
      "name": "union",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "left",
        "right"
      ],
      "description": "Union of two arrays without duplicates",
      "example": ":all = union >> <a, b>;",
      "codegen": "__kz.union({0}, {1})",
      "returns": "array"
    },
    {
      "id": "intersect",
      "name": "intersect",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "left",
        "right"
      ],
      "description": "Elements present in both arrays",
      "example": ":both = intersect >> <a, b>;",
      "codegen": "__kz.intersect({0}, {1})",
      "returns": "array"
    },
    {
      "id": "difference",
      "name": "difference",
      "aliases": [],
      "category": "arrays",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "left",
        "right"
      ],
      "description": "Elements in the first array that are not in the second",
      "example": ":onlyA = difference >> <a, b>;",
      "codegen": "__kz.difference({0}, {1})",
      "returns": "array"
    },
    {
      "id": "whereRows",
      "name": "whereRows",
      "aliases": [
        "filterRows"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "check"
      ],
      "description": "Table rows that satisfy a condition",
      "example": ":adults = whereRows >> <users, (row) -> row.age >= 18>;",
      "codegen": "({0} || []).filter({1})",
      "returns": "array"
    },
    {
      "id": "orderBy",
      "name": "orderBy",
      "aliases": [
        "sortRows"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "table",
        "key",
        "direction"
      ],
      "description": "Sort rows by a column (direction: \"asc\" or \"desc\")",
      "example": ":sorted = orderBy >> <users, \"age\", \"desc\">;",
      "codegen": "[...({0} || [])].sort((a, b) => ((a, b) => (a === b ? 0 : a > b ? 1 : -1))(a[{1}], b[{1}]) * ({2} === \"desc\" ? -1 : 1))",
      "returns": "array"
    },
    {
      "id": "groupBy",
      "name": "groupBy",
      "aliases": [
        "groupRows"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "Group rows by the value of a column",
      "example": ":byCity = groupBy >> <users, \"city\">;",
      "codegen": "({0} || []).reduce((groups, row) => (groups[row[{1}]] = groups[row[{1}]] || [], groups[row[{1}]].push(row), groups), {})",
      "returns": "object"
    },
    {
      "id": "pluck",
      "name": "pluck",
      "aliases": [
        "columnOf"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "An array of values from one column",
      "example": ":names = pluck >> <users, \"name\">;",
      "codegen": "({0} || []).map((row) => row[{1}])",
      "returns": "array"
    },
    {
      "id": "sumBy",
      "name": "sumBy",
      "aliases": [
        "totalBy"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "Sum of a numeric column",
      "example": ":revenue = sumBy >> <orders, \"amount\">;",
      "codegen": "({0} || []).reduce((total, row) => total + Number(row[{1}] || 0), 0)",
      "returns": "number"
    },
    {
      "id": "avgBy",
      "name": "avgBy",
      "aliases": [
        "averageBy"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "Average of a numeric column",
      "example": ":average = avgBy >> <orders, \"amount\">;",
      "codegen": "({0} || []).length ? ({0}).reduce((total, row) => total + Number(row[{1}] || 0), 0) / ({0}).length : 0",
      "returns": "number"
    },
    {
      "id": "countBy",
      "name": "countBy",
      "aliases": [
        "tally"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "Count how often each value appears in a column",
      "example": ":stats = countBy >> <users, \"city\">;",
      "codegen": "({0} || []).reduce((counts, row) => (counts[row[{1}]] = (counts[row[{1}]] || 0) + 1, counts), {})",
      "returns": "object"
    },
    {
      "id": "indexBy",
      "name": "indexBy",
      "aliases": [
        "keyedBy"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "Build a { columnValue: row } object for fast lookup",
      "example": ":byId = indexBy >> <users, \"id\">;",
      "codegen": "({0} || []).reduce((index, row) => (index[row[{1}]] = row, index), {})",
      "returns": "object"
    },
    {
      "id": "updateRows",
      "name": "updateRows",
      "aliases": [
        "patchRows"
      ],
      "category": "tables",
      "args": "list",
      "min": 3,
      "max": 3,
      "params": [
        "table",
        "check",
        "change"
      ],
      "description": "Return a new table where matching rows have the columns from `change` applied",
      "example": ":updated = updateRows >> <users, (row) -> row.age >= 18, (row) -> {active: true}>;",
      "codegen": "({0} || []).map((row) => (({1})(row) ? Object.assign({}, row, ({2})(row)) : row))",
      "returns": "array"
    },
    {
      "id": "columns",
      "name": "columns",
      "aliases": [
        "selectColumns",
        "pickColumns"
      ],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "keys"
      ],
      "description": "Keep only the listed columns in each row",
      "example": ":brief = columns >> <users, [\"id\", \"name\"]>;",
      "codegen": "({0} || []).map((row) => Object.fromEntries(({1} || []).map((key) => [key, row[key]])))",
      "returns": "array"
    },
    {
      "id": "rowCount",
      "name": "rowCount",
      "aliases": [
        "rowsCount"
      ],
      "category": "tables",
      "args": "single",
      "params": [
        "table"
      ],
      "description": "Number of rows in a table",
      "example": ":n = rowCount >> users;",
      "codegen": "__kz.rowCount({0})",
      "returns": "number"
    },
    {
      "id": "firstRow",
      "name": "firstRow",
      "aliases": [],
      "category": "tables",
      "args": "single",
      "params": [
        "table"
      ],
      "description": "The first row of a table, or null",
      "example": ":user = firstRow >> users;",
      "codegen": "__kz.firstRow({0})",
      "returns": "object"
    },
    {
      "id": "lastRow",
      "name": "lastRow",
      "aliases": [],
      "category": "tables",
      "args": "single",
      "params": [
        "table"
      ],
      "description": "The last row of a table, or null",
      "example": ":user = lastRow >> users;",
      "codegen": "__kz.lastRow({0})",
      "returns": "object"
    },
    {
      "id": "takeRows",
      "name": "takeRows",
      "aliases": [],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "count"
      ],
      "description": "The first n rows of a table",
      "example": ":top = takeRows >> <users, 10>;",
      "codegen": "__kz.takeRows({0}, {1})",
      "returns": "array"
    },
    {
      "id": "dropRows",
      "name": "dropRows",
      "aliases": [],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "count"
      ],
      "description": "Table rows without the first n rows",
      "example": ":rest = dropRows >> <users, 10>;",
      "codegen": "__kz.dropRows({0}, {1})",
      "returns": "array"
    },
    {
      "id": "distinctRows",
      "name": "distinctRows",
      "aliases": [],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "table",
        "key"
      ],
      "description": "Unique rows by a column name or function",
      "example": ":once = distinctRows >> <users, (u) -> u.email>;",
      "codegen": "__kz.distinctRows({0}, {1})",
      "returns": "array"
    },
    {
      "id": "sortRowsBy",
      "name": "sortRowsBy",
      "aliases": [],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "table",
        "key",
        "direction"
      ],
      "description": "Sort a table by a column and return a new table",
      "example": ":sorted = sortRowsBy >> <users, \"age\", \"desc\">;",
      "codegen": "__kz.sortRowsBy({rest})",
      "returns": "array"
    },
    {
      "id": "mergeTables",
      "name": "mergeTables",
      "aliases": [],
      "category": "tables",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "left",
        "right"
      ],
      "description": "Merge the rows of two tables, keeping every column",
      "example": ":all = mergeTables >> <admins, users>;",
      "codegen": "__kz.mergeTables({0}, {1})",
      "returns": "array"
    },
    {
      "id": "tableFromRows",
      "name": "tableFromRows",
      "aliases": [],
      "category": "tables",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "rows",
        "columns"
      ],
      "description": "Create a table from an array of objects (columns can be specified explicitly)",
      "example": ":users = tableFromRows >> <data, [\"id\", \"name\"]>;",
      "codegen": "__kz.tableFromRows({rest})",
      "returns": "array"
    },
    {
      "id": "requestHeader",
      "name": "requestHeader",
      "aliases": [
        "headerValue"
      ],
      "category": "server",
      "args": "single",
      "params": [
        "name"
      ],
      "description": "A header from the current HTTP request",
      "example": ":auth = requestHeader >> \"authorization\";",
      "codegen": "__kz.serverHeader({0})",
      "returns": "string"
    },
    {
      "id": "cors",
      "name": "cors",
      "aliases": [],
      "category": "server",
      "args": "single",
      "params": [
        "origin"
      ],
      "description": "Set Access-Control-Allow-Origin for every server response",
      "example": "cors >> \"https://example.com\";",
      "codegen": "__kz.serverCors({0})",
      "returns": "string"
    },
    {
      "id": "emit",
      "name": "emit",
      "aliases": [
        "emitEvent"
      ],
      "category": "integration",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "name",
        "detail"
      ],
      "description": "Dispatch a CustomEvent in the browser — listen from React, Vue or any host",
      "example": "emit >> <\"kuza:count\", { value: 5 }>;",
      "codegen": "__kz.emitEvent({rest})",
      "returns": "any"
    },
    {
      "id": "onEvent",
      "name": "onEvent",
      "aliases": [],
      "category": "integration",
      "args": "list",
      "min": 2,
      "max": 2,
      "params": [
        "name",
        "handler"
      ],
      "description": "Subscribe to a host event or another part of the application",
      "example": "onEvent >> <\"kuza:count\", (data) -> log >> data>;",
      "codegen": "__kz.onEvent({0}, {1})",
      "returns": "function"
    },
    {
      "id": "hostCall",
      "name": "hostCall",
      "aliases": [],
      "category": "integration",
      "args": "list",
      "min": 1,
      "params": [
        "name",
        "args"
      ],
      "description": "Call a function the host (React/Vue/Node) placed on globalThis",
      "example": ":result = hostCall >> <\"onLogin\", { id: 1 }>;",
      "codegen": "__kz.callHost({rest})",
      "returns": "any"
    },
    {
      "id": "hostValue",
      "name": "hostValue",
      "aliases": [],
      "category": "integration",
      "args": "single",
      "params": [
        "name"
      ],
      "description": "Read a value from the host's globalThis",
      "example": ":token = hostValue >> \"__INITIAL_STATE__\";",
      "codegen": "__kz.hostValue({0})",
      "returns": "any"
    },
    {
      "id": "footer",
      "name": "footer",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Page footer; Tailwind classes can be passed in <>",
      "example": "footer >> [ para >> \"Footer text\"; ];",
      "codegen": "__kz.uiOpen(\"footer\", {rest})",
      "returns": "void"
    },
    {
      "id": "main",
      "name": "main",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Main content area of the page; Tailwind classes can be passed in <>",
      "example": "main >> [ para >> \"Main content\"; ];",
      "codegen": "__kz.uiOpen(\"main\", {rest})",
      "returns": "void"
    },
    {
      "id": "article",
      "name": "article",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Article with headings and text; Tailwind classes can be passed in <>",
      "example": "article >> [ para >> \"Article text\"; ];",
      "codegen": "__kz.uiOpen(\"article\", {rest})",
      "returns": "void"
    },
    {
      "id": "aside",
      "name": "aside",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Sidebar column; Tailwind classes can be passed in <>",
      "example": "aside >> [ para >> \"Sidebar text\"; ];",
      "codegen": "__kz.uiOpen(\"aside\", {rest})",
      "returns": "void"
    },
    {
      "id": "grid",
      "name": "grid",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Grid layout that arranges cards automatically; Tailwind classes can be passed in <>",
      "example": "grid >> [ para >> \"Grid item\"; ];",
      "codegen": "__kz.uiOpen(\"grid\", {rest})",
      "returns": "void"
    },
    {
      "id": "hero",
      "name": "hero",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Large hero section at the top of a page; Tailwind classes can be passed in <>",
      "example": "hero >> [ para >> \"Hero text\"; ];",
      "codegen": "__kz.uiOpen(\"hero\", {rest})",
      "returns": "void"
    },
    {
      "id": "form",
      "name": "form",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Form with fields and a submit button; Tailwind classes can be passed in <>",
      "example": "form >> [ para >> \"Form fields\"; ];",
      "codegen": "__kz.uiOpen(\"form\", {rest})",
      "returns": "void"
    },
    {
      "id": "center",
      "name": "center",
      "aliases": [],
      "category": "site",
      "args": "block",
      "min": 0,
      "max": 1,
      "params": [
        "className"
      ],
      "description": "Centered block; Tailwind classes can be passed in <>",
      "example": "center >> [ para >> \"Centered text\"; ];",
      "codegen": "__kz.uiOpen(\"center\", {rest})",
      "returns": "void"
    },
    {
      "id": "subheading",
      "name": "subheading",
      "aliases": [
        "subhead",
        "h2"
      ],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "text",
        "className"
      ],
      "description": "Second-level subheading",
      "example": "subheading >> \"Features\";",
      "codegen": "__kz.siteSubheading({rest})",
      "returns": "void"
    },
    {
      "id": "small",
      "name": "small",
      "aliases": [
        "muted"
      ],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "text",
        "className"
      ],
      "description": "Small muted text",
      "example": "small >> \"Works without a bundler\";",
      "codegen": "__kz.siteSmall({rest})",
      "returns": "void"
    },
    {
      "id": "badge",
      "name": "badge",
      "aliases": [
        "tagBadge"
      ],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "text",
        "className"
      ],
      "description": "Small label badge",
      "example": "badge >> \"beta\";",
      "codegen": "__kz.siteBadge({rest})",
      "returns": "void"
    },
    {
      "id": "quote",
      "name": "quote",
      "aliases": [
        "cite"
      ],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 3,
      "params": [
        "text",
        "author",
        "className"
      ],
      "description": "Quote with an optional author",
      "example": "quote<\"A language should stay simple\", \"Someone\">;",
      "codegen": "__kz.siteQuote({rest})",
      "returns": "void"
    },
    {
      "id": "divider",
      "name": "divider",
      "aliases": [
        "hr"
      ],
      "category": "site",
      "args": "none",
      "params": [],
      "description": "Horizontal divider line",
      "example": "divider;",
      "codegen": "__kz.siteDivider()",
      "returns": "void"
    },
    {
      "id": "codeBlock",
      "name": "codeBlock",
      "aliases": [
        "code"
      ],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "code",
        "className"
      ],
      "description": "Monospace code block",
      "example": "codeBlock >> 'log >> \"hello\";';",
      "codegen": "__kz.siteCode({rest})",
      "returns": "void"
    },
    {
      "id": "checkbox",
      "name": "checkbox",
      "aliases": [
        "check"
      ],
      "category": "site",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "label",
        "name"
      ],
      "description": "Checkbox; read its value with fieldValue",
      "example": "checkbox<\"I agree\", \"agree\">;",
      "codegen": "__kz.siteCheckbox({rest})",
      "returns": "void"
    },
    {
      "id": "choices",
      "name": "choices",
      "aliases": [
        "dropdown"
      ],
      "category": "site",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "label",
        "options",
        "name"
      ],
      "description": "Drop-down list of options",
      "example": "choices<\"Plan\", [\"Free\", \"Pro\"], \"plan\">;",
      "codegen": "__kz.siteChoices({rest})",
      "returns": "void"
    },
    {
      "id": "all",
      "name": "all",
      "aliases": [
        "promiseAll"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "values"
      ],
      "description": "Wait for every Promise in an array",
      "example": ":results = all >> [fetchText<\"https://a\">, fetchText<\"https://b\">];",
      "codegen": "await __kz.all({0})",
      "returns": "array"
    },
    {
      "id": "allSettled",
      "name": "allSettled",
      "aliases": [
        "settleAll"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "values"
      ],
      "description": "Wait for every Promise and return fulfilled/rejected statuses",
      "example": ":results = allSettled >> tasks;",
      "codegen": "await __kz.allSettled({0})",
      "returns": "array"
    },
    {
      "id": "race",
      "name": "race",
      "aliases": [
        "promiseRace"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "values"
      ],
      "description": "The first Promise to settle",
      "example": ":first = race >> [fastTask<>, slowTask<>];",
      "codegen": "await __kz.race({0})",
      "returns": "any"
    },
    {
      "id": "any",
      "name": "any",
      "aliases": [
        "promiseAny"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "values"
      ],
      "description": "The first Promise that fulfils (rejections are ignored)",
      "example": ":ok = any >> [primary<>, fallback<>];",
      "codegen": "await __kz.any({0})",
      "returns": "any"
    },
    {
      "id": "timeout",
      "name": "timeout",
      "aliases": [
        "withTimeout"
      ],
      "category": "async",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "promise",
        "ms",
        "message"
      ],
      "description": "Limit how long to wait for a Promise",
      "example": ":data = timeout >> <task, 2000>;",
      "codegen": "await __kz.timeout({rest})",
      "returns": "any"
    },
    {
      "id": "retry",
      "name": "retry",
      "aliases": [
        "withRetry"
      ],
      "category": "async",
      "args": "list",
      "min": 1,
      "max": 2,
      "params": [
        "operation",
        "options"
      ],
      "description": "Retry an async operation with a delay and backoff",
      "example": ":data = retry >> <(()-> fetchJson<>()), { attempts: 3, delay: 200 }>;",
      "codegen": "await __kz.retry({rest})",
      "returns": "any"
    },
    {
      "id": "abortController",
      "name": "abortController",
      "aliases": [
        "newAbort"
      ],
      "category": "async",
      "args": "none",
      "params": [],
      "description": "Create an AbortController for cancelling async work",
      "example": ":ctrl = abortController<>;",
      "codegen": "__kz.abortController()",
      "returns": "AbortController"
    },
    {
      "id": "abortError",
      "name": "abortError",
      "aliases": [
        "cancelError"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "reason"
      ],
      "description": "Create a standard AbortError",
      "example": "throw >> abortError<\"cancelled\">;",
      "codegen": "__kz.abortError({0})",
      "returns": "Error"
    },
    {
      "id": "isAbortError",
      "name": "isAbortError",
      "aliases": [],
      "category": "async",
      "args": "single",
      "params": [
        "error"
      ],
      "description": "Check whether an error represents a cancellation",
      "example": "?isAbortError<e> >> [ log >> \"cancelled\"; ]",
      "codegen": "__kz.isAbortError({0})",
      "returns": "boolean"
    },
    {
      "id": "mapAsync",
      "name": "mapAsync",
      "aliases": [
        "asyncMap"
      ],
      "category": "async",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "items",
        "fn",
        "concurrency"
      ],
      "description": "Transform items asynchronously with a concurrency limit",
      "example": ":pages = mapAsync >> <urls, (url) -> fetchText<url>, 4>;",
      "codegen": "await __kz.mapAsync({rest})",
      "returns": "array"
    },
    {
      "id": "filterAsync",
      "name": "filterAsync",
      "aliases": [
        "asyncFilter"
      ],
      "category": "async",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "items",
        "predicate",
        "concurrency"
      ],
      "description": "Filter items asynchronously",
      "example": ":ok = filterAsync >> <urls, (url) -> checkUrl<url>, 4>;",
      "codegen": "await __kz.filterAsync({rest})",
      "returns": "array"
    },
    {
      "id": "forEachAsync",
      "name": "forEachAsync",
      "aliases": [
        "asyncEach"
      ],
      "category": "async",
      "args": "list",
      "min": 2,
      "max": 3,
      "params": [
        "items",
        "fn",
        "concurrency"
      ],
      "description": "Run an async action for each item with a concurrency limit",
      "example": "forEachAsync >> <files, (file) -> writeFile<file, \"...\">, 2>;",
      "codegen": "await __kz.forEachAsync({rest})",
      "returns": "void"
    },
    {
      "id": "collectAsync",
      "name": "collectAsync",
      "aliases": [
        "gatherAsync"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "iterable"
      ],
      "description": "Collect the values of an async iterator into an array",
      "example": ":all = collectAsync >> stream;",
      "codegen": "await __kz.collectAsync({0})",
      "returns": "array"
    },
    {
      "id": "promisify",
      "name": "promisify",
      "aliases": [
        "toPromise"
      ],
      "category": "async",
      "args": "single",
      "params": [
        "fn"
      ],
      "description": "Convert a callback-style (error, value) function into a Promise-returning function",
      "example": ":readAsync = promisify<fs.readFile>;",
      "codegen": "__kz.promisify({0})",
      "returns": "function"
    },
    {
      "id": "callSafely",
      "name": "callSafely",
      "aliases": [
        "safeCall"
      ],
      "category": "async",
      "args": "list",
      "min": 1,
      "max": 3,
      "params": [
        "fn",
        "thisArg",
        "args"
      ],
      "description": "Call a sync or async handler safely without losing errors",
      "example": "callSafely >> <handler, null, [event]>;",
      "codegen": "__kz.callSafely({rest})",
      "returns": "any"
    }
  ]
};
