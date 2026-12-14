# Vercel deployment notes

Create two Vercel projects from the same GitHub repository:

- Server root directory: `server`; set `DATABASE_URL` and `CLIENT_URL`.
- Client root directory: `client`; set `VITE_API_URL`.

Use the Supabase Transaction Pooler connection string for Vercel serverless deployment. Do not paste credentials into source files or commit `.env` files. After both projects deploy, update `CLIENT_URL` in the server environment and redeploy the server. Test CRUD on the hosted client.
