# SDK pagination guide

List endpoints are paginated with cursor pagination. Each response returns `data`, `next_cursor`, and `has_more`.

## Response shape

```json
{
  "data": [{ "id": "cus_1", "created_at": "2026-01-01T00:00:00Z" }],
  "next_cursor": "eyJpZCI6ImN1c18xIn0=",
  "has_more": true
}
```

## Page size and limits

The default page size is 25. Set `limit` up to the maximum of 100 records per page.

## Auto-pagination

The SDK supports auto-pagination with a lazy async iterator. It automatically fetches subsequent pages only as the loop asks for more items, so it can stream large result sets without loading everything into memory.

```js
const customers = client.customers.list({ limit: 100, sort: 'created_at:desc', filter: { status: 'active' } });

for await (const customer of customers) {
  console.log(customer.id);
}
```

Expected behavior: the iterator prints customers from all pages until `has_more` is false and `next_cursor` is null.

## Manual pagination

Use `next_cursor` as the cursor for the next page. Keep the same filter and sort values for every request.

```js
let cursor;
do {
  const page = await client.customers.list({
    limit: 100,
    cursor,
    sort: 'created_at:desc',
    filter: { status: 'active' }
  });
  for (const item of page.data) console.log(item.id);
  cursor = page.next_cursor;
} while (cursor);
```

## Ordering stability

Results use stable order by `created_at desc, id desc`. The `id` tie-breaker prevents duplicate or missing records when many customers have the same timestamp. Do not change query, filter, or sort while paging.

## Errors, resume, and rate limits

If a network error or `429` rate limit occurs, retry the failed page with the same cursor after exponential backoff and respect `Retry-After`. To resume after a process restart, persist the last successful cursor token.

## Memory and performance

Do not collect all pages into an array for large accounts. Prefer lazy iteration or streaming to avoid memory pressure and backpressure issues.
