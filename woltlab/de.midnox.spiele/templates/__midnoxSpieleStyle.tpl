{literal}<style>
.mxsGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:20px}
.mxsCard{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:linear-gradient(160deg,#1a1240,#0d0a22);border:1px solid rgba(168,85,247,.35);color:#f5f3ff!important;text-decoration:none!important;transition:transform .15s,box-shadow .15s,border-color .15s}
.mxsCard:hover,.mxsCard:focus{transform:translateY(-3px);border-color:#ec4899;box-shadow:0 10px 32px rgba(236,72,153,.28)}
.mxsCard img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#120a2e}
.mxsCard .mxsBody{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1}
.mxsCard h2{margin:0;font-size:20px;font-weight:800;color:#fff}
.mxsCard h2 span{color:#ec4899}
.mxsCard p{margin:0;color:#c4b5fd;font-size:14px;line-height:1.45;flex:1}
.mxsCard small{color:#22d3ee;font-size:13px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.mxsPlay{align-self:flex-start;margin-top:6px;background:linear-gradient(90deg,#7c3aed,#db2777);color:#fff;border-radius:999px;padding:6px 16px;font-weight:700;font-size:14px}
.mxsPlayer{position:relative;width:min(100%,calc((100vh - 160px)*16/9));aspect-ratio:16/9;margin:0 auto;border-radius:14px;overflow:hidden;background:#05060f;box-shadow:0 0 0 1px rgba(168,85,247,.45),0 12px 40px rgba(124,58,237,.25)}
.mxsPlayer iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block}
.mxsBar{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:center;margin:14px 0 4px;font-size:14px}
.mxsHint{color:#db2777;font-weight:600}
.mxsCols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:24px}
.mxsModes{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.mxsModes a{padding:4px 12px;border-radius:999px;border:1px solid var(--wcfContentBorderInner);font-size:13px;text-decoration:none}
.mxsModes a.active{background:linear-gradient(90deg,#7c3aed,#db2777);border-color:transparent;color:#fff}
.mxsTable{width:100%;border-collapse:collapse}
.mxsTable td,.mxsTable th{padding:8px 10px;border-bottom:1px solid var(--wcfContentBorderInner);text-align:left;vertical-align:middle}
.mxsTable th{font-size:12px;text-transform:uppercase;letter-spacing:.04em;opacity:.7}
.mxsTable .mxsNum{text-align:right;font-variant-numeric:tabular-nums;font-weight:700}
.mxsTable .mxsRank{width:44px;font-weight:800;text-align:center}
.mxsTable tr.mxsMe td{background:rgba(219,39,119,.1)}
.mxsUser{display:flex;align-items:center;gap:8px}
.mxsEmpty{opacity:.7;font-style:italic}
.mxsToast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%) translateY(30px);opacity:0;z-index:1000;background:#120f2e;color:#fff;border:1px solid #ec4899;border-radius:14px;padding:12px 20px;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.4);transition:.3s}
.mxsToast.show{opacity:1;transform:translateX(-50%)}
</style>{/literal}
