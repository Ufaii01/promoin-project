import { paymentMethodRepository } from "./payment-method.repository";

export const paymentMethodService = {
  list: () => paymentMethodRepository.findAll(),
};
