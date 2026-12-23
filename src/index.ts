import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from 'express-rate-limit';
import routes from "./routes/index.js";
import { errorHandler } from "./middlewares/error-middleware.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet())
app.use(cors(
  {
    origin: process.env.FRONTEND_URL,
    credentials: false
  }
));
app.use(express.json({limit: '10kb'}));

const authLimit = rateLimit({
  windowMs: 15*60*1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message:{
    status: 'error',
    message: 'Too many request, try again later'
  }
})

app.use('/auth/register', authLimit);
app.use('/auth/login', authLimit);

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "OK", timestamp: new Date().toISOString() });
});

app.use("/", routes);

app.use((_req, res) => {
  res.status(404).json({ status: "error", message: "Route not found" });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
