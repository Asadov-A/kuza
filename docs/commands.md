# Kuza command reference

> Generated from `packages/core/commands.json`. To change a command, update the catalogue and run `npm run generate`.

Version: 6.0.0. File extension: `.kuza`. A small language that compiles to JavaScript.

Total commands: **202**.

## Structures

| Syntax | What it does |
| --- | --- |
| `:name = value;` | Declare a variable. Inside a function or loop, using ":name = ..." again for an existing variable becomes an assignment. |
| `func name<a, b> >> [ ... ]` | Declare a function with parameters. |
| `?cond >> [ ... ] \|\| ?cond2 >> [ ... ] \|\| [ ... ]` | Condition: "?" means if, "\|\|" means else if / else. |
| `while<cond> >> [ ... ]` | A loop that repeats while a condition is true. |
| `for<init; cond; step> >> [ ... ]` | A counter-based loop. |
| `foreach<item : array> >> [ ... ]` | Iterate over every element of an array. |
| `try >> [ ... ] catch<e> >> [ ... ]` | Catch an error and handle it. |
| `:users = table<id, name, age>;` | Create a table with columns. Add a row with users.add<...>. This is in-memory data, not a SQL database. |
| `select columns from table where condition order by column desc limit N` | Query a table: choose columns, filter, sort and limit. Columns are read as variables. |
| `update table set column = value where condition;` | Change table rows that match a condition. Values can reference columns: age = age + 1. |
| `delete from table where condition;` | Delete table rows that match a condition. |
| `view Name<> >> [ ... ]` | Reactive Kuza screen: called once and again whenever its variables change. |
| `insert into users values <1, "Ava", 30>;` | Insert a row into a table. Values follow the column order from table<...>; an object is also accepted: insert into users <{ id: 1, name: "Ava" }>. |
| `use "lodash";
use math;
use "./helpers.kuza";` | Load a module: a built-in (math, time, random, text, json), a local file (quoted path) or an npm package (quoted name). Packages load through import, so browsers need an import map or a bundler. |

### Example program

```kuza
:name = "Kuza";
log >> `Hello, ${name}!`;

func add<a, b> >> [
  return a + b;
]

?add<2, 3> > 4 >> [
  log >> "More than four";
] || [
  log >> "Four or fewer";
]
```

## Keywords

| Keyword | What it does |
| --- | --- |
| `func` | Declare a function |
| `while` | Loop while a condition is true |
| `for` | Counter-based loop |
| `foreach` | Iterate over an array |
| `try` | Try running a block |
| `catch` | Catch an error from try |
| `return` | Return a value from a function |
| `break` | Exit a loop |
| `continue` | Skip to the next iteration |
| `throw` | Throw an error |
| `and` | Logical AND |
| `or` | Logical OR |
| `not` | Logical NOT |
| `true` | Boolean true |
| `false` | Boolean false |
| `null` | A null value |
| `select` | Query a table: columns, where, order by, limit |
| `update` | Modify rows in a table |
| `delete` | Delete rows from a table |
| `view` | Screen: a function that draws the page and re-runs when its variables change |

## Commands by category

### Output

| Command | What it does | Example |
| --- | --- | --- |
| `log` (print, logln) | Print a value to the console | `log >> "Hello, world!";` |
| `warn` (warning) | Print a warning in yellow | `warn >> "Careful!";` |
| `err` (logError) | Print an error in red | `err >> "Something went wrong";` |
| `alert` (notify) | Show a popup in the browser, or a line in the console in Node.js | `alert >> "Done!";` |
| `clear` (cls) | Clear the console | `clear;` |
| `table` | Print an array or object as a table | `table >> users;` |

### Types

| Command | What it does | Example |
| --- | --- | --- |
| `typeof` (type) | The type of a value: number, string, object, boolean... | `:t = typeof >> 42;` |
| `new` | Create an instance of a class from an npm package: new >> Database<":memory:">; | `:db = new >> Date<0>;` |
| `int` (toInt) | Convert a value to an integer | `:n = int >> "42";` |
| `float` (toFloat) | Convert a value to a floating-point number | `:x = float >> "3.14";` |
| `str` (toStr) | Convert a value to a string | `:s = str >> 42;` |
| `bool` (toBool) | Convert a value to true or false | `:ok = bool >> 1;` |
| `isNum` (isNumber) | Check whether a value is a number | `?isNum >> x >> [ log >> "number"; ]` |
| `isStr` (isString) | Check whether a value is a string | `?isStr >> x >> [ log >> "string"; ]` |
| `isArr` (isArray) | Check whether a value is an array | `?isArr >> items >> [ log >> "array"; ]` |
| `isObj` (isObject) | Check whether a value is an object | `?isObj >> user >> [ log >> "object"; ]` |

### Math

| Command | What it does | Example |
| --- | --- | --- |
| `abs` | Absolute value (without the sign) | `:n = abs >> -5;` |
| `max` | The largest of the given numbers | `:m = max >> <42, 17>;` |
| `min` | The smallest of the given numbers | `:m = min >> <42, 17>;` |
| `round` | Round to the nearest integer | `:n = round >> 3.6;` |
| `floor` | Round down | `:n = floor >> 3.9;` |
| `ceil` | Round up | `:n = ceil >> 3.1;` |
| `sqrt` | Square root | `:n = sqrt >> 16;` |
| `pow` | Raise a number to a power | `:n = pow >> <2, 10>;` |
| `rand` (random) | Random integer from 0 to max-1 | `:n = rand >> 100;` |
| `randRange` (randBetween) | Random integer from from to to, inclusive | `:n = randRange >> <1, 6>;` |
| `randPick` (pick) | Random element from an array | `:who = randPick >> ["Anya", "Boris", "Vera"];` |
| `sum` | Sum of the numbers in an array | `:total = sum >> [1, 2, 3];` |
| `avg` (average, mean) | Arithmetic mean of an array | `:m = avg >> [1, 2, 3, 4];` |
| `clamp` | Constrain a number to a range | `:n = clamp >> <150, 0, 100>;` |
| `sign` | Sign of a number: -1, 0 or 1 | `:s = sign >> -5;` |

### Strings

| Command | What it does | Example |
| --- | --- | --- |
| `upper` (uppercase, toUpper) | Convert a string to UPPERCASE | `:s = upper >> "hello";` |
| `lower` (lowercase, toLower) | Convert a string to lowercase | `:s = lower >> "HELLO";` |
| `trim` | Remove whitespace from both ends of a string | `:s = trim >> "  hi  ";` |
| `len` (length, size) | Length of a string or array, or the number of keys in an object | `:n = len >> "hello";` |
| `split` | Split a string into an array using a separator | `:parts = split >> <"a,b,c", ",">;` |
| `join` | Join an array into a string using a separator | `:s = join >> <["a", "b"], " \| ">;` |
| `replace` (replaceAll) | Replace every occurrence of a substring | `:s = replace >> <"a-b-c", "-", "+">;` |
| `contains` (includes, has) | Check whether a substring or element is present | `?contains >> <greeting, "hello"> >> [ log >> "found"; ]` |
| `startsWith` (beginsWith) | Check whether a string starts with a substring | `?startsWith >> <url, "https"> >> [ log >> "https"; ]` |
| `endsWith` | Check whether a string ends with a substring | `?endsWith >> <file, ".kuza"> >> [ log >> "our file"; ]` |
| `indexOf` (findIndex) | Position of a substring or element, or -1 if not found | `:i = indexOf >> <items, 42>;` |
| `slice` (substr) | Take part of a string or array | `:s = slice >> <"Kuza language", 0, 4>;` |
| `repeat` | Repeat a string several times | `:line = repeat >> <"-", 20>;` |
| `charAt` (char) | Character at a given position | `:c = charAt >> <"Kuza", 0>;` |
| `padLeft` (padStart) | Pad a string on the left to a given length | `:s = padLeft >> <"7", 3, "0">;` |
| `padRight` (padEnd) | Pad a string on the right to a given length | `:s = padRight >> <"7", 3, ".">;` |
| `words` | Split a string into words on whitespace | `:w = words >> "I am learning kuza";` |
| `capitalize` | Capitalize the first letter | `:s = capitalize >> "kuza";` |

### Arrays

| Command | What it does | Example |
| --- | --- | --- |
| `push` (add) | Append an element to the end of an array | `push >> <items, 42>;` |
| `pop` | Remove and return the last element of an array | `:last = pop >> items;` |
| `shift` | Remove and return the first element of an array | `:first = shift >> items;` |
| `unshift` | Prepend an element to the beginning of an array | `unshift >> <items, 0>;` |
| `filter` (where) | Keep elements for which the check returns true | `:adults = filter >> <users, (u) -> u.age >= 18>;` |
| `map` (transform) | Transform every element of an array with a function | `:squares = map >> <items, (x) -> x * x>;` |
| `find` (firstMatch) | Find the first element that passes the check | `:adult = find >> <users, (u) -> u.age >= 18>;` |
| `each` (forEach) | Run an action for every element | `each >> <items, (x) -> log >> x>;` |
| `sort` (sorted) | Sort an array (returns a copy) | `:sorted = sort >> [3, 1, 2];` |
| `reverse` (reversed) | Reverse an array or string (returns a copy) | `:r = reverse >> [1, 2, 3];` |
| `unique` (uniq) | Remove duplicate elements | `:u = unique >> [1, 1, 2, 3, 3];` |
| `removeAt` | Remove an element at a position (returns a copy) | `:r = removeAt >> <items, 0>;` |
| `count` | How many times a value appears in an array | `:n = count >> <[1, 2, 1], 1>;` |
| `flatten` (flat) | Flatten nested arrays by one level | `:f = flatten >> [[1, 2], [3]];` |
| `last` (tail) | The last element of an array | `:x = last >> [1, 2, 3];` |
| `take` (first) | The first n elements (returns a copy) | `:top3 = take >> <items, 3>;` |
| `drop` (skip) | A copy of the array without the first n elements | `:rest = drop >> <items, 2>;` |
| `chunk` (chunks) | Split an array into groups of `size` elements | `:pages = chunk >> <items, 10>;` |
| `sumOf` (totalOf) | Sum the values returned by a function for each element | `:total = sumOf >> <items, (x) -> x.price>;` |
| `reduce` (fold) | Reduce an array to one value with (acc, item) -> acc | `:total = reduce >> <items, (acc, x) -> acc + x, 0>;` |
| `flatMap` | Map each element and flatten the results into one array | `:tags = flatMap >> <posts, (p) -> p.tags>;` |
| `partition` | Split an array into [matching, rest] | `:groups = partition >> <users, (u) -> u.active>;` |
| `zip` | Combine two arrays into pairs by index | `:pairs = zip >> <names, ages>;` |
| `uniqueBy` | Remove duplicates using the value returned by a function | `:once = uniqueBy >> <users, (u) -> u.email>;` |
| `union` | Union of two arrays without duplicates | `:all = union >> <a, b>;` |
| `intersect` | Elements present in both arrays | `:both = intersect >> <a, b>;` |
| `difference` | Elements in the first array that are not in the second | `:onlyA = difference >> <a, b>;` |

### Objects

| Command | What it does | Example |
| --- | --- | --- |
| `keys` | List of an object's keys | `:k = keys >> user;` |
| `values` | List of an object's values | `:v = values >> user;` |
| `hasKey` (hasOwn) | Check whether an object has a key | `?hasKey >> <user, "name"> >> [ log >> user.name; ]` |
| `merge` (assign) | Merge two objects into a new one | `:all = merge >> <base, extra>;` |
| `jsonParse` (fromJson) | JSON string → object | `:user = jsonParse >> "{\"name\":\"Anya\"}";` |
| `jsonStringify` (toJson) | Object → pretty-printed JSON string | `:text = jsonStringify >> user;` |

### Time

| Command | What it does | Example |
| --- | --- | --- |
| `now` (timestamp) | Current time in milliseconds | `:t = now;` |
| `today` | Today's date in 2026-11-21 format | `log >> today;` |
| `date` (formatDate) | The date in local format | `:d = date;` |
| `year` | Current year | `log >> year;` |
| `month` | Current month (1-12) | `log >> month;` |
| `day` | Current day of the month | `log >> day;` |
| `wait` (sleep) | Wait for the given number of milliseconds | `wait >> 1000;` |

### Input

| Command | What it does | Example |
| --- | --- | --- |
| `prompt` (ask, input) | Ask the user for text | `:name = prompt >> "What is your name?";` |
| `confirm` (yesno) | Ask a yes/no question | `:ok = confirm >> "Continue?";` |

### Files

| Command | What it does | Example |
| --- | --- | --- |
| `readFile` (read) | Read a text file (Node.js only) | `:text = readFile >> "data.txt";` |
| `writeFile` (write) | Write text to a file, overwriting it (Node.js only) | `writeFile >> <"out.txt", "hello">;` |
| `appendFile` (append) | Append text to the end of a file (Node.js only) | `appendFile >> <"log.txt", "another line">;` |
| `exists` (fileExists) | Check whether a file or folder exists (Node.js only) | `?exists >> "data.txt" >> [ log >> readFile >> "data.txt"; ]` |
| `listDir` (ls) | List files in a folder (Node.js only) | `log >> listDir >> ".";` |
| `removeFile` (deleteFile) | Delete a file (Node.js only, use with care!) | `removeFile >> "temp.txt";` |

### HTTP

| Command | What it does | Example |
| --- | --- | --- |
| `httpGet` (get) | Make a GET request and return the response text | `:html = httpGet >> "https://example.com";` |
| `httpJson` (getJson) | Make a GET request and return the parsed JSON | `:data = httpJson >> "https://api.github.com";` |
| `httpPost` (post) | Make a POST request with a body and return the response text | `:res = httpPost >> <url, jsonStringify >> payload>;` |

### DOM

| Command | What it does | Example |
| --- | --- | --- |
| `domGet` | Find an element by CSS selector (browser) | `:title = domGet >> "h1";` |
| `domText` (text) | Set an element's text (browser) | `domText >> <"h1", "Hello!">;` |
| `domHtml` (html) | Set the HTML inside an element (browser) | `domHtml >> <"#app", "<b>Hello</b>">;` |
| `domStyle` (css) | Change a CSS property of an element (browser) | `domStyle >> <"h1", "color", "tomato">;` |
| `domOn` (on) | Subscribe to an element's event (browser) | `domOn >> <"#btn", "click", onClick>;` |
| `domAdd` (domAppend) | Append HTML to the end of an element (browser) | `domAdd >> <"#list", "<li>new</li>">;` |
| `domValue` (value) | Read or write an input field's value (browser) | `:text = domValue >> <"#name", null>;` |

### Utils

| Command | What it does | Example |
| --- | --- | --- |
| `error` (newError) | Create an error object | `:e = error >> "message";` |
| `assert` (expect) | Throw an error if a condition is false | `assert >> <age >= 18, "must be 18+">;` |
| `uuid` (id) | A random unique identifier | `:id = uuid;` |
| `clone` (copy, deepCopy) | Deep-copy an array or object | `:copy = clone >> items;` |
| `env` (getEnv) | Read an environment variable (Node.js) | `:key = env >> "KUZA_API_KEY";` |
| `args` (cliArgs) | Command-line arguments | `log >> args;` |

### Tables

| Command | What it does | Example |
| --- | --- | --- |
| `tableFrom` (fromRows, rowsToTable) | Turn an array of objects into a table | `:users = tableFrom >> data;` |
| `tableSave` (saveTable) | Save a table to a JSON file (Node.js only) | `tableSave >> <users, "users.json">;` |
| `tableLoad` (loadTable) | Load a table from a JSON file (Node.js only) | `:users = tableLoad >> "users.json";` |
| `whereRows` (filterRows) | Table rows that satisfy a condition | `:adults = whereRows >> <users, (row) -> row.age >= 18>;` |
| `orderBy` (sortRows) | Sort rows by a column (direction: "asc" or "desc") | `:sorted = orderBy >> <users, "age", "desc">;` |
| `groupBy` (groupRows) | Group rows by the value of a column | `:byCity = groupBy >> <users, "city">;` |
| `pluck` (columnOf) | An array of values from one column | `:names = pluck >> <users, "name">;` |
| `sumBy` (totalBy) | Sum of a numeric column | `:revenue = sumBy >> <orders, "amount">;` |
| `avgBy` (averageBy) | Average of a numeric column | `:average = avgBy >> <orders, "amount">;` |
| `countBy` (tally) | Count how often each value appears in a column | `:stats = countBy >> <users, "city">;` |
| `indexBy` (keyedBy) | Build a { columnValue: row } object for fast lookup | `:byId = indexBy >> <users, "id">;` |
| `updateRows` (patchRows) | Return a new table where matching rows have the columns from `change` applied | `:updated = updateRows >> <users, (row) -> row.age >= 18, (row) -> {active: true}>;` |
| `columns` (selectColumns, pickColumns) | Keep only the listed columns in each row | `:brief = columns >> <users, ["id", "name"]>;` |
| `rowCount` (rowsCount) | Number of rows in a table | `:n = rowCount >> users;` |
| `firstRow` | The first row of a table, or null | `:user = firstRow >> users;` |
| `lastRow` | The last row of a table, or null | `:user = lastRow >> users;` |
| `takeRows` | The first n rows of a table | `:top = takeRows >> <users, 10>;` |
| `dropRows` | Table rows without the first n rows | `:rest = dropRows >> <users, 10>;` |
| `distinctRows` | Unique rows by a column name or function | `:once = distinctRows >> <users, (u) -> u.email>;` |
| `sortRowsBy` | Sort a table by a column and return a new table | `:sorted = sortRowsBy >> <users, "age", "desc">;` |
| `mergeTables` | Merge the rows of two tables, keeping every column | `:all = mergeTables >> <admins, users>;` |
| `tableFromRows` | Create a table from an array of objects (columns can be specified explicitly) | `:users = tableFromRows >> <data, ["id", "name"]>;` |

### Site

| Command | What it does | Example |
| --- | --- | --- |
| `page` | Start a page: reset the content and set the tab title | `page >> "My site";` |
| `heading` | A large page heading | `heading >> "Hello!";` |
| `para` | A paragraph of text | `para >> "My first site with Kuza.";` |
| `button` | A button; the second argument is a handler, the third is a Tailwind class list | `button<"Click me", onClick>;` |
| `field` | An input field; the name is needed to read its value with fieldValue | `field<"Your name", "name">;` |
| `fieldValue` | Read what the user entered into the field with this name | `log >> fieldValue >> "name";` |
| `list` | A list: each array element becomes an item | `list >> ["First", "Second"];` |
| `link` | A link; the third argument is a Tailwind class list | `link<"Documentation", "https://example.com">;` |
| `image` | An image from a URL | `image<"./logo.png", "Logo">;` |
| `render` | Render everything built by the page commands (browser) | `render;` |
| `body` | A body container; pass Tailwind classes in <> | `body<"flex gap-4"> >> [ para >> "Text"; ];` |
| `box` | A box container; pass Tailwind classes in <> | `box<"flex gap-4"> >> [ para >> "Text"; ];` |
| `row` | A row container; pass Tailwind classes in <> | `row<"flex gap-4"> >> [ para >> "Text"; ];` |
| `column` (col) | A column container; pass Tailwind classes in <> | `column<"flex gap-4"> >> [ para >> "Text"; ];` |
| `card` | A card container; pass Tailwind classes in <> | `card<"flex gap-4"> >> [ para >> "Text"; ];` |
| `section` | A section container; pass Tailwind classes in <> | `section<"flex gap-4"> >> [ para >> "Text"; ];` |
| `nav` | A nav container; pass Tailwind classes in <> | `nav<"flex gap-4"> >> [ para >> "Text"; ];` |
| `header` | A header of the current request | `:agent = header >> "user-agent";` |
| `footer` | Page footer; Tailwind classes can be passed in <> | `footer >> [ para >> "Footer text"; ];` |
| `main` | Main content area of the page; Tailwind classes can be passed in <> | `main >> [ para >> "Main content"; ];` |
| `article` | Article with headings and text; Tailwind classes can be passed in <> | `article >> [ para >> "Article text"; ];` |
| `aside` | Sidebar column; Tailwind classes can be passed in <> | `aside >> [ para >> "Sidebar text"; ];` |
| `grid` | Grid layout that arranges cards automatically; Tailwind classes can be passed in <> | `grid >> [ para >> "Grid item"; ];` |
| `hero` | Large hero section at the top of a page; Tailwind classes can be passed in <> | `hero >> [ para >> "Hero text"; ];` |
| `form` | Form with fields and a submit button; Tailwind classes can be passed in <> | `form >> [ para >> "Form fields"; ];` |
| `center` | Centered block; Tailwind classes can be passed in <> | `center >> [ para >> "Centered text"; ];` |
| `subheading` (subhead, h2) | Second-level subheading | `subheading >> "Features";` |
| `small` (muted) | Small muted text | `small >> "Works without a bundler";` |
| `badge` (tagBadge) | Small label badge | `badge >> "beta";` |
| `quote` (cite) | Quote with an optional author | `quote<"A language should stay simple", "Someone">;` |
| `divider` (hr) | Horizontal divider line | `divider;` |
| `codeBlock` (code) | Monospace code block | `codeBlock >> 'log >> "hello";';` |
| `checkbox` (check) | Checkbox; read its value with fieldValue | `checkbox<"I agree", "agree">;` |
| `choices` (dropdown) | Drop-down list of options | `choices<"Plan", ["Free", "Pro"], "plan">;` |

### Storage

| Command | What it does | Example |
| --- | --- | --- |
| `storeGet` (loadData) | Read a value from localStorage (JSON), returning the fallback if it is missing | `:name = storeGet >> <"name", "world">;` |
| `storeSet` (saveData) | Save a value to localStorage and return it | `storeSet >> <"name", "Kuza">;` |
| `storeRemove` | Remove a value from localStorage | `storeRemove >> "name";` |
| `storeClear` | Clear localStorage for the current site | `storeClear;` |

### Server

| Command | What it does | Example |
| --- | --- | --- |
| `route` | Register an HTTP route; paths support parameters like /users/:id | `route >> <"GET", "/users/:id", showUser>;` |
| `respond` | Respond to the current request; objects are automatically converted to JSON | `respond >> <{ ok: true }, 200>;` |
| `param` | A path parameter from a route like /users/:id | `:id = param >> "id";` |
| `query` (queryParam) | A query-string parameter like ?name=value | `:q = query >> "q";` |
| `requestBody` (bodyData) | The current request body: a JSON object or a string | `:data = requestBody;` |
| `method` | The HTTP method of the current request | `:m = method;` |
| `serverPath` | The path of the current request | `:p = serverPath;` |
| `listen` | Start an HTTP server (Node.js only); used with kuza serve | `listen >> 3000;` |
| `requestHeader` (headerValue) | A header from the current HTTP request | `:auth = requestHeader >> "authorization";` |
| `cors` | Set Access-Control-Allow-Origin for every server response | `cors >> "https://example.com";` |

### Integration

| Command | What it does | Example |
| --- | --- | --- |
| `emit` (emitEvent) | Dispatch a CustomEvent in the browser — listen from React, Vue or any host | `emit >> <"kuza:count", { value: 5 }>;` |
| `onEvent` | Subscribe to a host event or another part of the application | `onEvent >> <"kuza:count", (data) -> log >> data>;` |
| `hostCall` | Call a function the host (React/Vue/Node) placed on globalThis | `:result = hostCall >> <"onLogin", { id: 1 }>;` |
| `hostValue` | Read a value from the host's globalThis | `:token = hostValue >> "__INITIAL_STATE__";` |

### Async

| Command | What it does | Example |
| --- | --- | --- |
| `all` (promiseAll) | Wait for every Promise in an array | `:results = all >> [fetchText<"https://a">, fetchText<"https://b">];` |
| `allSettled` (settleAll) | Wait for every Promise and return fulfilled/rejected statuses | `:results = allSettled >> tasks;` |
| `race` (promiseRace) | The first Promise to settle | `:first = race >> [fastTask<>, slowTask<>];` |
| `any` (promiseAny) | The first Promise that fulfils (rejections are ignored) | `:ok = any >> [primary<>, fallback<>];` |
| `timeout` (withTimeout) | Limit how long to wait for a Promise | `:data = timeout >> <task, 2000>;` |
| `retry` (withRetry) | Retry an async operation with a delay and backoff | `:data = retry >> <(()-> fetchJson<>()), { attempts: 3, delay: 200 }>;` |
| `abortController` (newAbort) | Create an AbortController for cancelling async work | `:ctrl = abortController<>;` |
| `abortError` (cancelError) | Create a standard AbortError | `throw >> abortError<"cancelled">;` |
| `isAbortError` | Check whether an error represents a cancellation | `?isAbortError<e> >> [ log >> "cancelled"; ]` |
| `mapAsync` (asyncMap) | Transform items asynchronously with a concurrency limit | `:pages = mapAsync >> <urls, (url) -> fetchText<url>, 4>;` |
| `filterAsync` (asyncFilter) | Filter items asynchronously | `:ok = filterAsync >> <urls, (url) -> checkUrl<url>, 4>;` |
| `forEachAsync` (asyncEach) | Run an async action for each item with a concurrency limit | `forEachAsync >> <files, (file) -> writeFile<file, "...">, 2>;` |
| `collectAsync` (gatherAsync) | Collect the values of an async iterator into an array | `:all = collectAsync >> stream;` |
| `promisify` (toPromise) | Convert a callback-style (error, value) function into a Promise-returning function | `:readAsync = promisify<fs.readFile>;` |
| `callSafely` (safeCall) | Call a sync or async handler safely without losing errors | `callSafely >> <handler, null, [event]>;` |

## Adding your own command

1. Edit `packages/core/commands.json`.
2. Add an entry to `commands`: name, category, arguments, parameters, description, example and `codegen`.
3. In `codegen` use `{0}`, `{1}` and so on for parameters, and `{rest}` for the remaining arguments.
4. Run `npm run generate` to update the data module, the documentation, grammar and snippets.

Example:

```json
{ "id": "shout", "name": "shout", "aliases": ["loud"], "category": "output",
  "args": "single", "params": ["text"], "description": "Print text in upper case",
  "example": "shout >> \"Hello\";", "codegen": "console.log(String({0}).toUpperCase() + \"!\")" }
```
