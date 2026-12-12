import { actions, useGame } from '../game/store';
import {
  ORNAMENTS,
  ORNAMENT_STEP,
  TREE_STAGES,
  TREE_THEMES,
  availableCountOf,
  placedCountOf,
} from '../game/tree';
import { playSfx } from '../audio';
import { OrnamentIcon } from '../components/TreeCanvas';
import { useToast } from '../components/Toast';

export function OrnamentsScreen() {
  const game = useGame();
  const notify = useToast();
  const tree = game.tree;
  const placedCount = placedCountOf(tree);
  const collectedKinds = ORNAMENTS.filter((o) => (tree.inventory[o.id] ?? 0) > 0).length;

  return (
    <div className="screen">
      <div className="panel flat">
        <div className="row between">
          <div>
            <h2>장식 도감 ({collectedKinds} / {ORNAMENTS.length})</h2>
            <div className="tiny dim">문제를 {ORNAMENT_STEP}개 맞힐 때마다 새 장식을 얻어요.</div>
          </div>
          <span className="chip gold">총 {tree.earnedTotal}개 획득</span>
        </div>
      </div>

      <div className="ornament-grid">
        {ORNAMENTS.map((o, idx) => {
          const owned = tree.inventory[o.id] ?? 0;
          const avail = availableCountOf(tree, o.id);
          const unlocked = owned > 0;
          const needCorrect = (idx + 1) * ORNAMENT_STEP;
          const remain = Math.max(0, needCorrect - game.totalCorrect);
          return (
            <div key={o.id} className={`panel tight ornament-card ${unlocked ? '' : 'locked'}`}>
              <OrnamentIcon ornamentId={o.id} size={48} silhouette={!unlocked} />
              <div className="small bold" style={{ marginTop: 4 }}>
                {unlocked ? o.name : '???'}
              </div>
              <div className="tiny dim" style={{ textAlign: 'center' }}>
                {unlocked
                  ? `보유 ${owned} · 남음 ${avail}`
                  : `정답 ${remain}개 더 필요`}
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel flat">
        <h3>트리 배경 테마</h3>
        <div className="col" style={{ gap: 8, marginTop: 8 }}>
          {TREE_THEMES.map((theme) => {
            const unlocked = tree.earnedTotal >= theme.minEarned;
            const active = tree.theme === theme.id;
            return (
              <div key={theme.id} className="row between" style={{ gap: 8 }}>
                <div className="grow">
                  <div className="small bold">{theme.name}</div>
                  <div className="tiny dim">
                    {unlocked ? theme.desc : `장식 ${theme.minEarned}개 획득 시 열림`}
                  </div>
                </div>
                <button
                  className={`btn sm ${active ? 'primary' : ''}`}
                  disabled={!unlocked || active}
                  onClick={() => {
                    actions.setTreeTheme(theme.id);
                    playSfx('pop');
                    notify(`${theme.name} 배경으로 바꿨어요.`);
                  }}
                >
                  {active ? '사용 중' : unlocked ? '선택' : '잠김'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="panel flat">
        <h3>트리 변화 단계</h3>
        <div className="col" style={{ gap: 8, marginTop: 8 }}>
          {TREE_STAGES.map((s) => {
            const reached = placedCount >= s.minPlaced;
            return (
              <div key={s.stage} className="row between" style={{ opacity: reached ? 1 : 0.55 }}>
                <div>
                  <div className="small bold">
                    Lv.{s.stage + 1} {s.name}
                  </div>
                  <div className="tiny dim">{s.desc}</div>
                </div>
                <span className={`chip ${reached ? 'mint' : ''}`}>
                  {reached ? '달성' : `장식 ${s.minPlaced}개`}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
