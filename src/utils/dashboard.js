import { getAmountToPay } from "src/utils/boletas";

// "Buenos días, Ana": only the first name, and without comma when there is none
export function getGreeting(user, date = new Date()) {
  const hour = date.getHours();
  const greeting =
    hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
  const firstName = String(user?.nom_usuario || "").trim().split(" ")[0];

  return firstName ? `${greeting}, ${firstName}` : greeting;
}

// What the client still has to pay, from the list of pending boletas
export function summarizePending(boletas) {
  const list = boletas || [];
  const total = list.reduce((sum, boleta) => sum + getAmountToPay(boleta), 0);

  return {
    count: list.length,
    total: Math.round(total * 100) / 100,
    inValidation: list.filter((boleta) => boleta.bProcessValidation).length,
  };
}

// The pages of the side menu, as big buttons (the dashboard itself and the
// logout entry are not shortcuts)
export function getQuickLinks(menu) {
  return (menu || []).filter(
    (item) => item.route && item.route !== "/dashboard"
  );
}
