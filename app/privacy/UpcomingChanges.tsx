import { PRIVACY_UPCOMING_NOTICE_DATE, PRIVACY_UPCOMING_EFFECTIVE_DATE } from '../lib/privacyNotice';

// 시행 전 "개정 예정" 안내. 아래 본문은 시행일까지 그대로 유효하다
export default function UpcomingChanges() {
  return (
    <section className="legal-upcoming" aria-labelledby="upcoming-title">
      <h2 id="upcoming-title" className="cm-h2">개정 예정 — {PRIVACY_UPCOMING_EFFECTIVE_DATE} 시행</h2>
      <p>
        <strong>우리 팟</strong>과 <strong>스팀 하이라이트</strong> 기능이 생기면서 처리하는 정보가 늘어나요.
        {' '}{PRIVACY_UPCOMING_EFFECTIVE_DATE}부터 아래 내용이 적용되고, 그 전까지는 이 안내 아래의 현재 방침이 그대로 유효해요.
      </p>

      <h3>머리말</h3>
      <ul>
        <li>&ldquo;게시판·투표·의견 보내기·AI 기능을 쓸 때&rdquo;가 &ldquo;게시판·투표·의견 보내기·AI·우리 팟 기능을 쓸 때&rdquo;로 바뀌어요.</li>
      </ul>

      <h3>&ldquo;이름&rdquo;을 &ldquo;실명&rdquo;으로 바꾸는 문장</h3>
      <div className="legal-table-wrap">
        <table className="legal-table">
          <thead>
            <tr><th>위치</th><th>지금</th><th>{PRIVACY_UPCOMING_EFFECTIVE_DATE}부터</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>머리말</td>
              <td>이름·전화번호·이메일 같은 신원 정보를 받지 않아요.</td>
              <td>실명·전화번호·이메일 같은 신원 정보를 받지 않아요.</td>
            </tr>
            <tr>
              <td>1번</td>
              <td>이름·생년월일 같은 정보는 요구하지 않아요.</td>
              <td>실명·생년월일 같은 정보는 요구하지 않아요.</td>
            </tr>
            <tr>
              <td>6번</td>
              <td>사이트는 이름 등 신원 정보를 갖고 있지 않아</td>
              <td>사이트는 실명 등 신원 정보를 갖고 있지 않아</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li>우리 팟에서 쓰는 이름은 별명이면 충분해요. 실명을 쓰지 않아도 돼요.</li>
      </ul>

      <h3>1. 처리하는 정보와 목적에 추가</h3>
      <div className="legal-table-wrap">
        <table className="legal-table">
          <thead>
            <tr><th>언제</th><th>처리하는 정보</th><th>목적</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>우리 팟 만들기·참가</td>
              <td>이름(12자 이내, 로그인하지 않은 경우), 고른 캐릭터 번호, 참가 상태와 가능한 시각, 손님 구분 쿠키 값을 변환한 값, 만든·참가 시각 / 로그인한 경우 사이트가 정한 사용자 번호</td>
              <td>링크로 모인 사람 표시, 내 자리 확인, 모인 인원에 맞는 게임 추천</td>
            </tr>
            <tr>
              <td>우리 팟 사용</td>
              <td>&ldquo;해봤어&rdquo;·&ldquo;싫어&rdquo;를 누른 게임, 정한 게임과 시각, &ldquo;어제 했어?&rdquo; 답(했는지, 기분, 한마디 60자 이내)</td>
              <td>추천에서 제외, 같은 팟 사람들에게 결과 표시</td>
            </tr>
            <tr>
              <td>우리 팟 만들기·참가 횟수 확인</td>
              <td>IP 해시, 만들기·참가 구분, 시각</td>
              <td>도배 제한</td>
            </tr>
            <tr>
              <td>스팀 하이라이트 혼자 보기(버튼을 눌렀을 때만)</td>
              <td>플레이 시간, 업적과 달성 시각, 공개로 올린 스크린샷</td>
              <td>하이라이트 보여주기 (보여주기만 하고 저장하지 않음)</td>
            </tr>
            <tr>
              <td>우리 팟 기록 가져오기(Steam으로 참가하면서 &ldquo;기록 가져오기&rdquo;에 동의한 사람만)</td>
              <td>게임을 정할 때: 플레이 시간 / 다음 날 하이라이트를 만들 때: 플레이 시간, 업적과 달성 시각, 공개로 올린 스크린샷 / 이 중 저장하는 것은 그날 플레이 시간 계산에 쓰는 값과 하이라이트에 쓴 기록뿐</td>
              <td>그날 플레이 시간 계산, 우리 팟 하이라이트 보여주기</td>
            </tr>
            <tr>
              <td>하이라이트 이용 통계(개인 식별 불가)</td>
              <td>시작한 횟수, 끝까지 본 횟수, 사진 넣기와 보내기를 누른 횟수의 하루 합계</td>
              <td>기능 개선</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul>
        <li><strong>기록 가져오기 동의</strong>는 참가자마다 각자 해요. 동의하지 않아도 우리 팟은 쓸 수 있어요.</li>
        <li><strong>팟 링크를 아는 사람은 누구나</strong> 참가자의 이름(로그인한 경우 Steam 닉네임·프로필 사진), 상태, 정한 게임, 한마디, 하이라이트(그날 플레이 시간, 업적, 스크린샷)를 볼 수 있어요.</li>
        <li>로그인한 참가자의 <strong>공개 보유 게임 목록</strong>은 추천에서 이미 가진 게임을 빼는 데만 서버에서 써요. 누가 어떤 게임을 가졌는지는 다른 참가자에게 보여주지 않아요.</li>
        <li>Steam 로그인의 목적에 &ldquo;우리 팟 추천에서 보유 게임 제외&rdquo;가 더해져요.</li>
        <li>로그인하지 않은 사람이 나중에 같은 브라우저에서 Steam으로 로그인한 뒤 팟을 쓰면, 손님 때의 자리·기록이 로그인 계정으로 옮겨져요.</li>
        <li>만 14세 미만은 우리 팟도 이용할 수 없으며, 나이는 따로 확인하지 않아요.</li>
      </ul>

      <h3>Steam 로그인 안내에서 바뀌는 문장</h3>
      <div className="legal-table-wrap">
        <table className="legal-table">
          <thead>
            <tr><th>지금</th><th>{PRIVACY_UPCOMING_EFFECTIVE_DATE}부터</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Steam 보유 게임은 게임 번호만 저장하고, 플레이 시간은 저장하지 않아요.</td>
              <td>Steam 보유 게임은 게임 번호만 저장해요. 플레이 시간은 혼자 보는 하이라이트 버튼을 눌렀을 때, 그리고 우리 팟에서 &ldquo;기록 가져오기&rdquo;에 동의한 경우 게임을 정할 때와 다음 날 하이라이트를 만들 때 가져와요. 저장하는 것은 우리 팟의 그날 플레이 시간 계산에 쓰는 값(계산이 끝나면 지우고, 늦어도 10일 안에 지움)과 하이라이트에 쓴 기록뿐이에요.</td>
            </tr>
            <tr>
              <td>받지 않는 정보: 이메일, 친구 목록, 플레이 시간, 위시리스트, 결제 정보, Steam 비밀번호.</td>
              <td>받지 않는 정보: 이메일, 친구 목록, 위시리스트, 결제 정보, Steam 비밀번호.</td>
            </tr>
            <tr>
              <td>로그인하지 않아도 사이트의 기능은 모두 쓸 수 있어요(&ldquo;보유 중&rdquo; 표시만 로그인해야 보여요).</td>
              <td>로그인하지 않아도 사이트를 이용할 수 있어요(&ldquo;보유 중&rdquo; 표시와 스팀 하이라이트는 로그인해야 해요).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>2. 보유 기간과 파기에 추가</h3>
      <ul>
        <li><strong>우리 팟</strong>: 참가를 취소하면 참가 정보와 &ldquo;어제 했어?&rdquo; 답을 바로 지워요. &ldquo;해봤어&rdquo;·&ldquo;싫어&rdquo;는 팟이 지워질 때까지 남아요. 만든 사람이 팟을 지우면 모두 바로 지워요.</li>
        <li>로그인한 사용자의 참가 정보·반응·한마디·하이라이트 기록은 <strong>[내 정보 삭제]</strong> 때(또는 마지막 로그인 후 1년 자동 삭제 때) 함께 지워요.</li>
        <li>로그인한 사람이 한 명도 없는 팟은 <strong>마지막 활동</strong>(참가·상태 변경·나가기·반응·게임 정하기·&ldquo;어제 했어?&rdquo;) 후 <strong>1년</strong>이 지나면 매일 자동으로 지워요.</li>
        <li>로그인한 사람이 한 명이라도 있는 팟은 유지해요. 그 사람이 나가거나 탈퇴해 아무도 남지 않으면 위 1년 규칙을 따라요.</li>
        <li>도배 제한용 IP 해시는 <strong>하루</strong>가 지나면 매일 정리할 때 지워요(최대 이틀).</li>
        <li><strong>플레이 시간 계산에 쓴 값</strong>: 계산이 끝나면 지우고, 계산하지 않았어도 늦어도 <strong>10일</strong> 안에 지워요.</li>
        <li><strong>하이라이트에 쓴 기록</strong>: 팟과 같은 기간 보관해요. <strong>[내 정보 삭제]</strong>를 하거나 팟에서 나가면 그 사람 기록은 바로 지워요.</li>
        <li><strong>하이라이트 이용 통계</strong>: 개인을 알아볼 수 없는 하루 합계로만 남고, <strong>1년</strong>이 지나면 지워요.</li>
      </ul>

      <h3>3. 처리 위탁과 국외 이전에서 바뀌는 내용</h3>
      <ul>
        <li>Valve Corporation(미국)에 Steam ID로 보내는 조회 요청이 더해져요. 혼자 보는 하이라이트는 버튼을 눌렀을 때(플레이 시간·업적·스크린샷), 우리 팟은 &ldquo;기록 가져오기&rdquo;에 동의한 사람에 대해 게임을 정할 때(플레이 시간)와 다음 날 하이라이트를 만들 때(플레이 시간·업적·스크린샷)예요.</li>
        <li>&ldquo;해당 기능(게시판·투표·AI·Steam 로그인)을 이용하지 않으면 돼요&rdquo;의 기능 목록이 &ldquo;게시판·투표·AI·Steam 로그인·우리 팟&rdquo;으로 바뀌어요.</li>
      </ul>

      <h3>5. 쿠키에 추가</h3>
      <ul>
        <li>꼭 필요한 쿠키가 4개에서 5개가 돼요.</li>
        <li><code>pot_guest</code>: 우리 팟에 로그인 없이 참가할 때만 저장되는 무작위 값. 내 자리를 알아보는 데만 써요. 1년 뒤 만료돼요. 서버에는 변환한 값만 저장해요. 지우면 내 자리를 바꿀 수 없어요.</li>
      </ul>

      <h3>6. 이용자의 권리에 추가</h3>
      <ul>
        <li><strong>[내 정보 삭제]</strong> 버튼을 누르면 저장된 Steam ID·닉네임·사진 주소·보유 게임 번호와 함께 우리 팟 참가 정보와 하이라이트 기록도 지워요.</li>
        <li>로그인하지 않고 참가한 팟의 정보는 그 브라우저에서 &ldquo;나가기&rdquo;로 지울 수 있어요. 쿠키를 지웠다면 팟 링크와 이름을 알려 주시면 지워요.</li>
      </ul>

      <p className="legal-date">공지일: {PRIVACY_UPCOMING_NOTICE_DATE} · 시행 예정일: {PRIVACY_UPCOMING_EFFECTIVE_DATE}</p>
    </section>
  );
}
