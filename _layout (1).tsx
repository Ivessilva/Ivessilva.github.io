import { Redirect, Tabs } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { C, F } from '@/lib/constants';
import { useStore } from '@/store/AppStore';

function Icon({ name, color }: { name: string; color: string }) {
  const p = { stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      {name === 'hoje' && <><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 7v5l3 2" {...p} /></>}
      {name === 'resumo' && <Path d="M5 20V11M12 20V5M19 20v-7" {...p} />}
      {name === 'casa' && <Path d="M3 11l9-7 9 7M5 10v10h14V10" {...p} />}
      {name === 'metas' && <><Circle cx={12} cy={12} r={9} {...p} /><Circle cx={12} cy={12} r={5} {...p} /><Circle cx={12} cy={12} r={1} {...p} /></>}
      {name === 'ajustes' && <><Path d="M4 7h10M18 7h2M4 17h4M12 17h8" {...p} /><Circle cx={16} cy={7} r={2} {...p} /><Circle cx={10} cy={17} r={2} {...p} /></>}
    </Svg>
  );
}

const TABS: [string, string][] = [['hoje', 'Hoje'], ['resumo', 'Resumo'], ['casa', 'Casa'], ['metas', 'Metas'], ['ajustes', 'Ajustes']];

export default function TabsLayout() {
  const { profile } = useStore();
  if (!profile?.onboarded) return <Redirect href="/welcome" />;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: C.g,
      tabBarInactiveTintColor: C.dim,
      tabBarStyle: { backgroundColor: C.panel, borderTopColor: C.line },
      tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11, lineHeight: 14, paddingBottom: 2 },
      sceneStyle: { backgroundColor: C.bg },
    }}>
      {TABS.map(([name, title]) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={name} color={String(color)} /> }} />
      ))}
    </Tabs>
  );
}
