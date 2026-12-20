import unittest,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"backend"))
import app
from fastapi import HTTPException
class Tests(unittest.TestCase):
 def test_catalog(self):
    c=app.catalog();self.assertTrue(any(x["model"]=="Dolphin Surf Comfort" for x in c));self.assertGreaterEqual(len(c),330);self.assertTrue(any(x.get("net") for x in c));self.assertFalse(any("battery" in x for x in c))
 def test_positions(self):
    self.assertEqual(app.positions("53.8,10.7;52.5,13.4",3),[(53.8,10.7),(52.5,13.4)])
    for s in ["nan,0","91,0","0,181","0,0;1,1;2,2;3,3"]:
      with self.assertRaises(HTTPException):app.positions(s,3)
 def test_segments(self):
    g=[[10.0,53.0,0],[10.5,53.1,100],[11.0,53.2,50],[12.0,53.3,0]]
    r=app.segment_route(g,150,1.5,{"average_speed":[[0,2,80],[2,3,120]]})
    self.assertAlmostEqual(sum(x["distance"] for x in r),150)
    self.assertAlmostEqual(sum(x["climb"] for x in r),100)
    self.assertAlmostEqual(sum(x["descent"] for x in r),100)
    self.assertTrue(all(0<=x["heading"]<360 for x in r))
 def test_missing_keys(self):
    with self.assertRaises(HTTPException):app.require("", "Test")
if __name__=="__main__":unittest.main()
