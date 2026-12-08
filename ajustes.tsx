import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { StylePicker } from '@/components/Sheets';
import { Btn, Card, H1, H2, Mut, Row, Screen, Sheet, T, XButton, s } from '@/components/ui';
import { income } from '@/lib/calc';
import { C, F, SOURCE_KEYS, SRC, STYLES } from '@/lib/constants';
import { money, num, uid } from '@/lib/format';
import { useProfile, useStore } from '@/store/AppStore';

export default function Ajustes() {
  const profile = useProfile();
  const { updateProfile, resetToday, resetAll } = useStore();
  const [styleOpen, setStyleOpen] = useState(false);
  const [confirm, setConfirm] = useState<'today' | 'all' | null>(null);
  const inc = income(profile);
  const sources = SOURCE_KEYS.filter(k => profile.sel[k]).map(k => SRC[k].t).join(' + ') || 'não definido';

  const doReset = async () => {
    if (confirm === 'today') resetToday();
    else { await resetAll(); router.replace('/welcome'); }
    setConfirm(null);
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={40}>
        <H1 style={{ fontSize: 24 }}>Ajustes</H1>
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })}>
          <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ gap: 2, flex: 1 }}><T style={{ fontFamily: F.bold }}>Perfil de renda</T><Mut>{sources} · {money(inc.hourly)}/h</Mut></View>
            <T style={{ color: C.g }}>Editar ▸</T>
          </Card>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => setStyleOpen(true)}>
          <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ gap: 2, flex: 1 }}><T style={{ fontFamily: F.bold }}>Estilo do contador</T><Mut>{profile.clock.layout === 'anel' ? 'Anel' : 'Barra'} · {STYLES[profile.clock.style].n}</Mut></View>
            <T style={{ color: C.g }}>Mudar ▸</T>
          </Card>
        </Pressable>

        <Card>
          <H2>Atividades extras</H2>
          <Mut>Aparecem ao tocar em “Começar atividade extra”. Nome · valor por hora (R$).</Mut>
          {profile.kinds.map(kd => (
            <Row key={kd.id} style={{ gap: 8 }}>
              <TextInput style={[s.input, { flex: 1.4 }]} defaultValue={kd.n} accessibilityLabel="Nome da atividade" placeholderTextColor="#6F847A"
                onEndEditing={e => { const v = e.nativeEvent.text.trim().slice(0, 40) || 'Atividade'; updateProfile(p => { const x = p.kinds.find(y => y.id === kd.id); if (x) x.n = v; }); }} />
              <TextInput style={[s.input, { flex: 1 }]} defaultValue={String(kd.r).replace('.', ',')} keyboardType="decimal-pad" accessibilityLabel="Valor por hora em reais"
                onEndEditing={e => { const v = num(e.nativeEvent.text); updateProfile(p => { const x = p.kinds.find(y => y.id === kd.id); if (x) x.r = v; }); }} />
              <XButton label="Remover atividade" onPress={() => updateProfile(p => { p.kinds = p.kinds.filter(x => x.id !== kd.id); })} />
            </Row>
          ))}
          <Btn title="+ Nova atividade" kind="ghost" onPress={() => updateProfile(p => { p.kinds.push({ id: uid(), n: 'Nova atividade', r: 40 }); })} />
        </Card>

        <Card>
          <H2>Seus dados</H2>
          <Mut>Salvos neste aparelho.</Mut>
          <Btn title="Apagar registros de hoje" kind="warn" onPress={() => setConfirm('today')} />
          <Btn title="Apagar tudo e recomeçar" kind="warn" onPress={() => setConfirm('all')} />
        </Card>
        <T style={{ fontSize: 11, color: C.dim }}>Time i$ Money · os valores são estimativas a partir do que você informou.</T>
      </Screen>

      <StylePicker visible={styleOpen} onClose={() => setStyleOpen(false)} />
      <Sheet visible={!!confirm} onClose={() => setConfirm(null)} closeLabel="Cancelar">
        <H2 style={{ fontSize: 18 }}>{confirm === 'all' ? 'Apagar tudo?' : 'Apagar os registros de hoje?'}</H2>
        <Mut size={13}>{confirm === 'all' ? 'Seu perfil, metas, pessoas e todo o histórico serão apagados. Não dá para desfazer.' : 'As atividades extras, o tempo perdido e os gastos de hoje serão apagados.'}</Mut>
        <Btn title="Sim, apagar" kind="warn" onPress={doReset} />
      </Sheet>
    </View>
  );
}
