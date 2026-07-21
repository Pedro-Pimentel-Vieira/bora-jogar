const PALAVRAS_TECNICAS = [
  "prisma",
  "database",
  "constraint",
  "unique",
  "foreign key",
  "connect",
];

export function mensagemErro(error: any): string {
  const msg = error?.response?.data?.message;

  if (!msg || typeof msg !== "string") {
    return "Erro inesperado. Tente novamente.";
  }

  const msgLower = msg.toLowerCase();
  if (PALAVRAS_TECNICAS.some((palavra) => msgLower.includes(palavra))) {
    return "Erro inesperado. Tente novamente.";
  }

  return msg;
}
