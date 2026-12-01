/** Ícones sugeridos, agrupados por assunto. Qualquer emoji também pode ser digitado. */
export const CATEGORY_ICON_GROUPS: { label: string; icons: string[] }[] = [
  {
    label: "Trabalho e PJ",
    icons: [
      "💼",
      "🧾",
      "📊",
      "📈",
      "📉",
      "🏢",
      "💻",
      "🖥️",
      "🤝",
      "📝",
      "🖨️",
      "☎️",
      "📮",
      "⚖️",
      "🏛️",
      "📑",
    ],
  },
  {
    label: "Dinheiro",
    icons: ["💰", "💵", "💳", "🪙", "💸", "🏦", "🏧", "🐷", "💎", "📥", "📤", "🔁", "🧮", "💹"],
  },
  {
    label: "Casa e contas",
    icons: [
      "🏠",
      "🏡",
      "🏘️",
      "🛋️",
      "🛏️",
      "🧹",
      "🧺",
      "🔧",
      "🛠️",
      "💡",
      "⚡",
      "💧",
      "🔥",
      "📶",
      "🔑",
      "🏗️",
    ],
  },
  {
    label: "Mercado e comida",
    icons: ["🛒", "🍽️", "🍔", "🍕", "☕", "🥖", "🍎", "🥩", "🍺", "🍷", "🍰", "🛵"],
  },
  {
    label: "Transporte",
    icons: ["🚗", "⛽", "🅿️", "🚌", "🚇", "🚕", "🏍️", "🚲", "✈️", "🛣️", "🧳", "🔩"],
  },
  {
    label: "Saúde e cuidados",
    icons: ["💊", "🏥", "🩺", "🦷", "👓", "🧠", "🏋️", "🧘", "💇", "💅", "🧴", "❤️"],
  },
  {
    label: "Família e pets",
    icons: ["👶", "🧸", "👨‍👩‍👧", "🎒", "🐾", "🐶", "🐱", "🎁", "💍", "🎂", "👕", "👟"],
  },
  {
    label: "Educação",
    icons: ["📚", "🎓", "✏️", "🏫", "🌐", "🗣️"],
  },
  {
    label: "Lazer e assinaturas",
    icons: ["🎬", "📺", "🎮", "🎵", "🎧", "🎟️", "🏖️", "⚽", "🎨", "📷", "🎉", "📱", "☁️", "📦"],
  },
  {
    label: "Outros",
    icons: ["⭐", "📌", "🛡️", "🙏", "🌱", "❓"],
  },
];

export const CATEGORY_ICON_OPTIONS = CATEGORY_ICON_GROUPS.flatMap((group) => group.icons);
