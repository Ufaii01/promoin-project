import { Router } from "express";
import { paymentMethodController } from "./payment-method.controller";

export const paymentMethodRoutes = Router();

paymentMethodRoutes.get("/payment-methods", paymentMethodController.list);
