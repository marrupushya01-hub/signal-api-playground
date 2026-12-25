import { uid } from "./codeGenerators.js";

// Read the subset of shell quoting used by Signal's cURL exporter.
// Only parse text. Never evaluate substitutions or execute the command.
function splitArgs(input) {
  const args = [];
  let quote = "", word = "", started = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (c === "\\" && quote !== "'") {
      const next = input[++i];
      if (next === undefined) return null;
      if (next === "\n") continue;
      if (next === "\r" && input[i + 1] === "\n") {
        i++;
        continue;
      }
      if (quote && !['"', "\\", "$", "`"].includes(next)) word += "\\";
      word += next;
    } else if (quote) {
      if (c === quote) quote = "";
      else word += c;
    } else if (c === "'" || c === '"') {
      quote = c;
    } else if (/\s/.test(c)) {
      if (started) args.push(word);
      word = "";
      started = false;
      continue;
    } else {
      word += c;
    }
    started = true;
  }
  if (quote) return null;
  if (started) args.push(word);
  return args;
}

export function parseCurl(cmd) {
  const args = splitArgs(cmd);
  if (!args || args[0] !== "curl") return null;
  const headers = [], data = [];
  let url = "", method = "";
  for (let i = 1; i < args.length; i++) {
    const arg = args[i];
    if (["-s", "--silent", "-L", "--location", "--compressed", "-sS"].includes(arg)) continue;
    if (!arg.startsWith("-")) {
      if (url) return null;
      url = arg;
      continue;
    }
    const value = args[++i];
    if (value === undefined) return null;
    switch (arg) {
      case "-X":
      case "--request":
        method = value.toUpperCase();
        break;
      case "-H":
      case "--header": {
        const colon = value.indexOf(":");
        const key = value.slice(0, colon).trim();
        if (colon < 1 || !key) return null;
        headers.push({ id: uid(), key, value: value.slice(colon + 1).trim(), enabled: true });
        break;
      }
      case "-d":
      case "--data":
      case "--data-raw":
        data.push(value);
        break;
      case "--url":
        if (url || value.startsWith("-")) return null;
        url = value;
        break;
      default:
        return null;
    }
  }
  if (!url) return null;
  return { method: method || (data.length ? "POST" : "GET"), url, headers, body: data.join("&") };
}
