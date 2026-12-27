// Firebase also notifies the auth observer during an interactive sign-in.
// Finish setting the registration name before writing the profile, and let
// only the interactive path submit the draft.
export function createLoginFlow({ saveProfile, importPreparedAccount, saveDraft, onError }) {
  let syncingUid;
  let signingIn = false;
  let observedUser = null;

  function startSync(user) {
    if (!user || syncingUid === user.uid) return;
    syncingUid = user.uid;
    void saveProfile(user)
      .then(() => {
        if (syncingUid === user.uid) return importPreparedAccount(user);
      })
      .catch(onError);
  }

  return {
    observe(user) {
      observedUser = user;
      if (!user) syncingUid = undefined;
      else if (!signingIn) startSync(user);
    },
    async signIn(authenticate) {
      if (signingIn) return false;
      signingIn = true;
      try {
        const user = await authenticate();
        startSync(user);
        // Link writes require Firebase Auth, not the optional admin import.
        await saveDraft(user);
        return true;
      } finally {
        signingIn = false;
        startSync(observedUser);
      }
    },
  };
}
