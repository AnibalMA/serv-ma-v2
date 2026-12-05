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

// The API reports an empty invoice list with ok: false and a specific message.
export function getInvoiceList(response) {
  if (!Array.isArray(response?.data)) throw new Error("Invalid invoice response");
  if (response.ok === true) {
    const valid = response.data.every((invoice) =>
      invoice && typeof invoice === "object" &&
      invoice.monto_facturado != null && invoice.monto_facturado !== "" &&
      [invoice.monto_facturado, invoice.monto_cancelado].every(
        (amount) => amount == null || amount === "" || Number.isFinite(Number(amount))
      )
    );
    if (!valid) throw new Error("Invalid invoice amount");
    return response.data;
  }
  if (response.ok === false && response.sMessage === "No se encontraron boletas" && !response.data.length) return [];
  throw new Error("Invoice request failed");
}

export function getPendingUsers(response) {
  const users = response?.data_agrupada?.usuarios;
  if (!users || typeof users !== "object") throw new Error("Invalid pending users response");
  const values = Object.values(users);
  if (response.ok === true) {
    const valid = values.every((user) =>
      user && typeof user === "object" &&
      user.total_pendiente != null && user.total_pendiente !== "" &&
      Number.isFinite(Number(user.total_pendiente)) &&
      user.cantidad_boletas != null && user.cantidad_boletas !== "" &&
      Number.isInteger(Number(user.cantidad_boletas)) && Number(user.cantidad_boletas) >= 0
    );
    if (!valid) throw new Error("Invalid pending users data");
    return values;
  }
  if (response.ok === false && response.sMessage === "No se encontraron boletas pendientes" && !values.length) return [];
  throw new Error("Pending users request failed");
}

export function getPlatformList(response) {
  if (response?.ok !== true || !Array.isArray(response.data) ||
    !response.data.every((platform) => platform && typeof platform === "object" && !Array.isArray(platform))) {
    throw new Error("Invalid platform response");
  }
  return response.data;
}

export function getUniquePlatforms(platforms) {
  const unique = new Map();
  platforms.forEach((platform, index) => {
    const key = platform.cod_plataforma || platform.IdPlataforma || platform.desc_plataforma || index;
    if (!unique.has(key)) unique.set(key, platform);
  });
  return [...unique.values()];
}

export function getLatestPaid(invoices) {
  return invoices.reduce((latest, invoice) => {
    if (!invoice.fecha_cancelado || Number.isNaN(Date.parse(invoice.fecha_cancelado))) return latest;
    return !latest || Date.parse(invoice.fecha_cancelado) > Date.parse(latest.fecha_cancelado) ? invoice : latest;
  }, null);
}

export function getPaidAmount(invoice) {
  const amount = invoice?.monto_cancelado;
  return amount == null || amount === "" || !Number.isFinite(Number(amount))
    ? null
    : Number(amount);
}
