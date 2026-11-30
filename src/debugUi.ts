export const isDebugUiEnabled = (search: string) =>
    new URLSearchParams(search).get("debugui") === "1";
