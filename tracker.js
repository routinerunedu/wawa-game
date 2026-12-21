/* 플레이 데이터 수집 (구글 앱스크립트로 전송)
 * ENDPOINT 에 앱스크립트 웹앱 배포 주소(…/exec)를 넣으세요. 비워 두면 아무것도 보내지 않습니다. */
const ENDPOINT = "https://script.google.com/macros/s/AKfycbxP47TRiGrpApFJNhyVDtZCc80eC19zuN1Jf-R7w_tsVXsKh0G-bIDB2mEh3zluSZqw5A/exec";

const Tracker = (() => {
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const ids = [newId(), newId()];
  let profile = JSON.parse(localStorage.getItem("wawa_profile") || "null");

  function send(type, data) {
    if (!ENDPOINT) return;
    const body = JSON.stringify({ type, center: profile?.center || "", player: profile?.player || "", ...data });
    fetch(ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body,
      keepalive: true,
    }).catch(() => {});
  }

  return {
    get profile() { return profile; },
    setProfile(center, player) {
      profile = { center, player };
      localStorage.setItem("wawa_profile", JSON.stringify(profile));
      send("visit", { device: /Mobi/.test(navigator.userAgent) ? "모바일" : "PC" });
    },
    playId: (i) => ids[i],
    restart(i) { ids[i] = newId(); },
    send,
  };
})();
