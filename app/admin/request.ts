export async function request(payload?: object) {
  const response = await fetch(
    "/api/admin",
    payload
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : { cache: "no-store" },
  );
  const value = await response.json();
  if (!response.ok)
    throw Error(value.error || "Unable to complete the request");
  return value;
}
