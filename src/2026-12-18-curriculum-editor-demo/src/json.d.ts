interface JSON {
  // Match the standard overload, but require callers to narrow the parsed value.
  parse(text: string, reviver?: (this: any, key: string, value: any) => any): unknown
}
