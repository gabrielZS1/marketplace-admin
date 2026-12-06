import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBusinessStore } from "../store/businessStore";
import { isAnyTopBannerVisible } from "../utils/topBanners";

/**
 * Padding do topo pro conteúdo das telas com abas.
 * Quando uma faixa do topo (SubscriptionBanner / ProfileIncompleteBanner) está visível,
 * ela já ocupa a área do status bar,
 * então o conteúdo não precisa reservar o inset de novo.
 */
export function useContentTopPadding(extra = 14) {
  const insets = useSafeAreaInsets();
  const status = useBusinessStore((s) => s.status);

  const bannerVisible = isAnyTopBannerVisible(status);

  return (bannerVisible ? 6 : insets.top) + extra;
}
