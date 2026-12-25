export const money = (n: number) => "NPR " + (n / 100).toLocaleString("en-US");
export const date = (s: string) =>
  new Date(s).toLocaleString("en-GB", {
    timeZone: "Asia/Kathmandu",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " NPT";
