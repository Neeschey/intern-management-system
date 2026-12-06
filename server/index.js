// Local server: npm start / npm run dev.
import app, { connectDb } from './app.js';

await connectDb();
const port = process.env.PORT || 5050;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
