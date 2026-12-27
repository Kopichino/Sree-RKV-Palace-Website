// The public site no longer publishes a booking calendar.
export function GET() {
  return new Response(null, { status: 410 });
}
