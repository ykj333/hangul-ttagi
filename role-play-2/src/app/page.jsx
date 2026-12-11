import Script from 'next/script';

export default function RolePlayPage() {
  return (
    <>
      <main className="app-shell">
        <section className="panel" aria-labelledby="app-title">
          <div className="sky" aria-hidden="true">
            <span className="cloud cloud-one"></span>
            <span className="cloud cloud-two"></span>
            <span className="sun"></span>
          </div>

          <div className="heading">
            <p className="badge" id="modelBadge">Realtime Voice AI</p>
            <h1 id="app-title">유치원 역할놀이 AI</h1>
            <p>친구야, 오늘은 어떤 놀이를 해볼까?</p>
          </div>

          <form id="roleplayForm" className="controls">
            <fieldset>
              <legend>역할놀이 주제</legend>
              <div className="topic-grid" id="topicGrid">
                <label className="topic-card selected" data-topic-card>
                  <input type="radio" name="topic" value="hospital" defaultChecked />
                  <img className="topic-illustration" src="/topics/hospital.webp" alt="" width="76" height="76" />
                  <span className="topic-name">병원놀이</span>
                </label>
                <label className="topic-card" data-topic-card>
                  <input type="radio" name="topic" value="picnic" />
                  <img className="topic-illustration" src="/topics/picnic.webp" alt="" width="76" height="76" />
                  <span className="topic-name">소꿉놀이</span>
                </label>
                <label className="topic-card" data-topic-card>
                  <input type="radio" name="topic" value="cafe" />
                  <img className="topic-illustration" src="/topics/cafe.webp" alt="" width="76" height="76" />
                  <span className="topic-name">커피숍놀이</span>
                </label>
                <label className="topic-card" data-topic-card>
                  <input type="radio" name="topic" value="salon" />
                  <img className="topic-illustration" src="/topics/salon.webp" alt="" width="76" height="76" />
                  <span className="topic-name">미장원놀이</span>
                </label>
                <label className="topic-card" data-topic-card>
                  <input type="radio" name="topic" value="shoe" />
                  <img className="topic-illustration" src="/topics/shoe.webp" alt="" width="76" height="76" />
                  <span className="topic-name">신발가게 놀이</span>
                </label>
                <label className="topic-card" data-topic-card>
                  <input type="radio" name="topic" value="chef" />
                  <img className="topic-illustration" src="/topics/chef.webp" alt="" width="76" height="76" />
                  <span className="topic-name">식당 요리사 놀이</span>
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend>목소리 선택</legend>
              <div className="voice-switch" role="radiogroup" aria-label="목소리 선택">
                <label className="voice-card selected" data-voice-card>
                  <input type="radio" name="voiceStyle" value="calm" defaultChecked />
                  <span className="voice-mark" aria-hidden="true">♡</span>
                  <span>다정한 목소리</span>
                </label>
                <label className="voice-card" data-voice-card>
                  <input type="radio" name="voiceStyle" value="energetic" />
                  <span className="voice-mark" aria-hidden="true">★</span>
                  <span>활기찬 목소리</span>
                </label>
              </div>
            </fieldset>

            <button className="start-button" id="startButton" type="submit">
              역할놀이 시작하기
            </button>
          </form>

          <section className="playroom" id="playroom" hidden>
            <div className="status-card">
              <div className="pulse" aria-hidden="true"></div>
              <div>
                <p id="statusText">연결 준비 중</p>
                <strong id="sceneTitle">역할놀이</strong>
              </div>
            </div>
            <div className="transcript" id="transcript" aria-live="polite"></div>
            <div className="play-actions">
              <button type="button" id="muteButton">마이크 끄기</button>
              <button type="button" id="stopButton">끝내기</button>
            </div>
          </section>
        </section>
      </main>
      <Script src="/roleplay.js" />
    </>
  );
}
