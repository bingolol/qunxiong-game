"""阶段2 · 四场景取证脚本（注入浏览器执行，产出同视口截图 + 断言结果）

场景：
  A 开局（无 pending 朝议遮挡）
  B 秦吞楚/晋/郑/蜀
  C 琉球易主
  D 旧 qx-core/1 存档读入（真实 fixture）

用法：把本文件内容通过 CDP evaluate_script 注入执行；不落盘为页面脚本。
"""
SCENARIOS = r"""
(() => {
  const out = [];
  function closeModal(){ const b=document.getElementById('mClose'); if(b && document.getElementById('modal').classList.contains('on')) b.click(); }
  function paint(){ QXMAP.render(QXUI.state); syncMapLabels && syncMapLabels(); }
  function owner(rid){ return QX.ownerOf(QXUI.state, rid); }
  function snap(tag){
    closeModal(); paint();
    const om = {}; for (let r=1;r<=32;r++) om[r]=owner(r);
    const zhu = [2,3,5,9,15,19,20,23].map(r=>r+':'+om[r]).join(' ');
    out.push({tag, stats:{...QXMAP.stats}, owners:{
      qin:QX.nationRegions(QXUI.state,'秦'), extinct:QX.extinctNationIds(QXUI.state),
      chu:owner(20), qiong:owner(20), ryukyu:owner(32),
    }, sample:zhu});
  }
  window.__STAGE2 = out;
  window.__SCEN = {
    A: function(){ snap('A-开局'); },
    B: function(){
      const r = QX.annexRegions(QXUI.state, '楚', '秦');
      const r2 = QX.annexRegions(QXUI.state, '晋', '秦');
      const r3 = QX.annexRegions(QXUI.state, '郑', '秦');
      const r4 = QX.annexRegions(QXUI.state, '蜀', '秦');
      QXUI.state = r.state || r2.state || r3.state || r4.state || QXUI.state;
      QXUI.state = r4.state || r3.state || r2.state || r.state || QXUI.state;
      QXUI.renderAll(); snap('B-秦吞楚晋郑蜀');
    },
    C: function(){
      const r = QX.setRegionOwner(QXUI.state, 32, '郑', {reason:'阶段2 取证：琉球易主'});
      QXUI.state = r.state || QXUI.state; QXUI.renderAll(); snap('C-琉球易主');
    },
    D: function(){
      // 真实 qx-core/1 fixture
      const url = '../tests/fixtures/save-v1-newgame.json';
      // file:// 下不能 fetch；用 XHR 同步拿（仅测试取证用，运行时路径不依赖它）
      const x = new XMLHttpRequest(); x.open('GET', url, false); x.send(null);
      const st = QX.deserialize(x.responseText);
      QXUI.state = st; QXUI.renderAll(); snap('D-旧档读入');
    }
  };
  return 'installed';
})()
"""
