import { Router } from "express";
import { answerQuestion } from "../services/chatbot";

export const router = Router();

router.post("/chat", (req, res) => {
  const message = (req.body?.message as string) || "";
  const { answer, matchedTopic } = answerQuestion(message);
  res.json({ answer, matchedTopic });
});
