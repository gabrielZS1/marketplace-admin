import { createNativeStackNavigator } from "@react-navigation/native-stack";

import OnboardingNoticeScreen from "../screens/onboarding/OnboardingNoticeScreen";
import CategoryScreen from "../screens/onboarding/CategoryScreen";
import BasicInfoScreen from "../screens/onboarding/BasicInfoScreen";
import WorkLocationScreen from "../screens/onboarding/WorkLocationScreen";
import AddressScreen from "../screens/onboarding/AddressScreen";
import AddressConfirmationScreen from "../screens/onboarding/AddressConfirmationScreen";
import LocationConfirmationScreen from "../screens/onboarding/LocationConfirmationScreen";
import TeamSizeScreen from "../screens/onboarding/TeamSizeScreen";
import WorkingHoursScreen from "../screens/onboarding/WorkingHoursScreen";
import ServicesScreen from "../screens/onboarding/ServicesScreen";
import CompleteScreen from "../screens/onboarding/CompleteScreen";
import WelcomeScreen from "../screens/onboarding/WelcomeScreen";
import AddressSearchScreen from "../screens/onboarding/AddressSearchScreen";
import VerifyEmailScreen from "../screens/auth/VerifyEmailScreen";

const Stack = createNativeStackNavigator();

export default function OnboardingStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Aviso: sem concluir o cadastro, o estabelecimento não aparece para os clientes. */}
      <Stack.Screen name="Notice" component={OnboardingNoticeScreen} />
      <Stack.Screen name="Category" component={CategoryScreen} />
      <Stack.Screen name="BasicInfo" component={BasicInfoScreen} />
      <Stack.Screen name="WorkLocation" component={WorkLocationScreen} />
      <Stack.Screen name="Address" component={AddressScreen} />
      <Stack.Screen name="AddressConfirmation" component={AddressConfirmationScreen} />
      <Stack.Screen name="LocationConfirmation" component={LocationConfirmationScreen} />
      <Stack.Screen name="TeamSize" component={TeamSizeScreen} />
      <Stack.Screen name="WorkingHours" component={WorkingHoursScreen} />
      <Stack.Screen name="Services" component={ServicesScreen} />
      <Stack.Screen name="Complete" component={CompleteScreen} />
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="AddressSearch" component={AddressSearchScreen} />
      <Stack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
      {/* Próximas telas entram aqui conforme construímos */}
    </Stack.Navigator>
  );
}