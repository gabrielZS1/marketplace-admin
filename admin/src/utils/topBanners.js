// Quais faixas aparecem no topo do app (acima das abas). A primeira visível ocupa a área
// da barra de status; o conteúdo das telas usa isso para não reservar o espaço duas vezes.

/** Teste grátis / pagamento pendente (SubscriptionBanner). */
export function isSubscriptionBannerVisible(status) {
  return (
    !!status &&
    status.active !== false &&
    (status.subscriptionStatus === "TRIAL" || status.subscriptionStatus === "PAST_DUE")
  );
}

/**
 * Perfil incompleto (ProfileIncompleteBanner): só para o dono, enquanto faltar alguma das
 * 6 etapas do perfil. Sem as 6 o estabelecimento não aparece para os clientes.
 * `profileComplete` vem do /businesses/me; se o servidor ainda não manda, não mostra.
 */
export function isProfileBannerVisible(status) {
  return (
    !!status &&
    status.role !== "EMPLOYEE" &&
    status.active !== false &&
    status.profileComplete === false
  );
}

export function isAnyTopBannerVisible(status) {
  return isSubscriptionBannerVisible(status) || isProfileBannerVisible(status);
}
