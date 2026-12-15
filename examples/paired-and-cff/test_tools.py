import csv,io,json,unittest,yaml
from pathlib import Path
from cff_license import check
from paired_report import read,report,summarize


from holm_check import holm
from paired_report import exact_p
from fractions import Fraction
from math import comb


class Tests(unittest.TestCase):
    def test_holm(self):
        self.assertEqual(holm(['0.03','0.01','0.011','0.6']),list(map(Fraction,['0.06','0.04','0.04','0.6'])))
        self.assertEqual(holm(['0.5','0.5','1']),[1,1,1])
        for bad in ([],['NaN'],['2'],['-0.1']):
            with self.assertRaises(ValueError):
                holm(bad)
    def test_exact(self):
        for n in range(31):
            for b in range(n+1):
                ref=sum(comb(n,k) for k in range(n+1) if abs(2*k-n)>=abs(2*b-n))
                self.assertEqual(exact_p(b,n-b),Fraction(ref,2**n))
    def test_license(self):
        for tag in ['MIT','Apache-2.0','GPL-3.0-only','CC-BY-4.0']:
            self.assertEqual(check('license: '+tag),tag)
    def test_policy(self):
        for doc in ['license: [MIT]','license: [MIT, Apache-2.0]','license: mit','license: GPL-2.0','license: MIT OR Apache-2.0','license: null','license: false','license: 1','license: MIT\nlicense: MIT','license: MIT\n---\nlicense: MIT','license: unknown','preferred-citation:\n  license: MIT','license: [MIT','license: {a: MIT}', '']:
            with self.subTest(doc=doc),self.assertRaises((ValueError,yaml.YAMLError)):
                check(doc)
    def test_input(self):
        for body in ['','x,1,0,a\nx,0,1,a','x,,0,a','x,1,2,a','x,1,0,',' x,0,1,a','x,1,0',',1,0,a']:
            with self.subTest(body=body),self.assertRaises(ValueError):
                read(io.StringIO('id,a,b,slice\n'+body))
    def test_fixtures(self):
        for name, losses,gains,ci,p in [('steady',0,3,[0,.3],.25),('churn',5,8,[-.2,.5],.5810546875)]:
            with open(name+'.csv') as f:
                value=report(f)
            self.assertEqual(value,json.loads(Path(name+'.json').read_text()))
            v=value['overall']
            self.assertEqual((v['a_only'],v['b_only'],v['percentile_95'],v['p_decimal']),(losses,gains,ci,p))
            self.assertEqual(v['delta_b_minus_a'],.15)
        self.assertEqual(value['slices']['literal']['delta_b_minus_a'],-.3)
    def test_edges(self):
        for loss,gain,p in [(0,0,1),(0,6,.03125),(2,9,.0654296875),(5,5,1)]:
            rows=[('x',1,0,'a')]*loss+[('y',0,1,'b')]*gain+[('z',0,0,'c')]
            v=summarize(rows,42)
            reverse=summarize([(i,b,a,g) for i,a,b,g in rows],42)
            self.assertEqual(v['p_decimal'],p)
            self.assertEqual(v['p_decimal'],reverse['p_decimal'])
            self.assertEqual(v['delta_b_minus_a'],-reverse['delta_b_minus_a'])
            self.assertEqual(v['no_discordance'],not(loss+gain))

if __name__=='__main__':
    unittest.main()
