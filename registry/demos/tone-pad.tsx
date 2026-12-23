import { TonePad } from "@/components/ui/tone-pad";

const versions = [
  [
    "Good news! Your desk ships Friday.",
    "Good news! Your desk ships this Friday. Sorry we kept you waiting, and thanks for being so nice about it!",
    "Good news! Your desk ships this Friday. Sorry we kept you waiting, and thanks for being so nice about it! The oak took ages to arrive, but it's a beauty. We've popped a little something in the box for you, too.",
  ],
  [
    "Your desk ships this Friday.",
    "Your desk ships this Friday. Sorry for the wait, and thank you for your patience.",
    "Your desk ships this Friday. Sorry for the wait, and thank you for your patience. The oak arrived late from our supplier. We've taken the delivery fee off your order to make up for it.",
  ],
  [
    "Your order ships on Friday.",
    "Your order ships on Friday, 23 January. We apologise for the delay and thank you for your patience.",
    "Your order ships on Friday, 23 January. We apologise for the delay, which was caused by a late timber delivery, and thank you for your patience. The delivery fee has been refunded to your original payment method.",
  ],
];

export default function TonePadDemo() {
  return <TonePad versions={versions} start={{ x: 0.5, y: 0.12 }} />;
}
