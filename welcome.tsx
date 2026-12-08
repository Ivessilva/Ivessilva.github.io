import { router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lcd } from '@/components/Clock';
import { AppIcon } from '@/components/AppIcon';
import { Btn, Mut, T } from '@/components/ui';
import { C, F } from '@/lib/constants';

export default function Welcome() {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: ins.top + 56, paddingBottom: ins.bottom + 32, paddingHorizontal: 22, justifyContent: 'space-between' }}>
      <View style={{ gap: 28 }}>
        <AppIcon size={76} />
        <View style={{ gap: 10 }}>
          <T accessibilityRole="header" accessibilityLabel="Time is Money" style={{ fontFamily: F.display, fontSize: 40, letterSpacing: -0.8 }}>
            Time i<T style={{ fontFamily: F.display, fontSize: 40, color: C.g }}>$</T> Money
          </T>
          <T style={{ color: C.mut, fontSize: 17, lineHeight: 24 }}>Tempo é dinheiro. Descubra quanto vale cada minuto seu, e veja seu dia em horas.</T>
        </View>
        <View style={{ alignSelf: 'center' }}>
          <Lcd text="08:25:12" w={30} h={54} color={C.g} gap={3} />
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <Btn title="Começar" onPress={() => router.replace('/onboarding')} style={{ minHeight: 54 }} />
        <Mut style={{ textAlign: 'center' }}>Seus dados ficam salvos neste aparelho.</Mut>
      </View>
    </View>
  );
}
