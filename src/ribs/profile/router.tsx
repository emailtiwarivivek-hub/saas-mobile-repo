import { useStore } from '../core';
import type { ProfileInteractor } from './interactor';
import { ProfileView } from './view';

export function ProfileRouter({ profile }: { profile: ProfileInteractor }) {
  const { busy } = useStore(profile);
  return <ProfileView name={profile.name} business={profile.business} picker={profile.picker}
    logout={profile.signOut} busy={busy} openWeb={profile.openWeb} />;
}
