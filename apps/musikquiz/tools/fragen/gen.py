import collections
def write(gid, title, tags_doc, Q):
  for q in Q:
    assert len(q)==7 and len(set(q[1:5]))==4, q
    for x in q: assert "'" not in x and '\\' not in x, q
  import os; P=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','js','genres','%s_fragen.js'%gid)
  out='// Wissensfragen %s: [Frage, richtig, falsch, falsch, falsch, Themen, Erklärung]\n// Themen: %s\n\'use strict\';\nGENRE_BY(\'%s\').trivia = [\n'%(title,tags_doc,gid)
  out+=''.join('  ['+', '.join("'"+x+"'" for x in q)+'],\n' for q in Q)+'];\n'
  open(P,'w').write(out)
  print(gid,len(Q),dict(collections.Counter(t for q in Q for t in q[5].split())))
