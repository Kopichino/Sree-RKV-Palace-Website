// Direct enquiries and Agoda replace on-site room reservations.
export function GET() {
  return new Response(null, { status: 410 });
}
export const POST = GET;
