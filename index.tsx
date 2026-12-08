import { Redirect } from 'expo-router';
import { useStore } from '@/store/AppStore';

export default function Index() {
  const { profile } = useStore();
  return <Redirect href={profile?.onboarded ? '/hoje' : '/welcome'} />;
}
