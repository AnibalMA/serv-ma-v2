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

// What all the users owe, from the admin list of pending boletas
export function summarizeAllPending(response) {
  // The backend sends the users as an object keyed by user code
  const users = Object.values(response?.data_agrupada?.usuarios || {});
  const total = users.reduce((sum, user) => sum + Number(user.total_pendiente || 0), 0);

  return {
    users: users.length,
    count: users.reduce((sum, user) => sum + Number(user.cantidad_boletas || 0), 0),
    total: Math.round(total * 100) / 100,
  };
}
