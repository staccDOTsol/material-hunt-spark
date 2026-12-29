"""Cross-reference every real object and every generated worksheet against the archived API.
Run on prep by default or supply inference as the first argument after a real model run."""
from pathlib import Path
import sys, json, re, hashlib, datetime
here=Path(__file__).resolve().parent
mode=sys.argv[1] if len(sys.argv)>1 else 'prep'
assert mode in ('prep','inference')
base=here/mode
read=lambda p:json.loads(p.read_text())
doc=read(here/'met-2026-12-28T063545.json')
records={str(x['id']):x for x in doc['records']}
assert len(records)==len(doc['records'])==24
receipt=read(base/'checks.json')
assert receipt['mode']==('prep' if mode=='prep' else 'spark')
assert receipt['records']==len(records)==receipt['review']+receipt['accepted']
for entry in receipt['checks']:
    data=(base/entry['name']).read_bytes()
    assert hashlib.sha256(data).hexdigest()==entry['sha256']
    assert len(data)==entry['bytes'] and entry['harness_delivery']=='passed'
key=(base/'teacher.md').read_text()
hunt=(base/'hunt.md').read_text()
match=r'\]\(https://www.metmuseum.org/art/collection/search/(\d+)\)'
assert sorted(re.findall(match,key))==sorted(records)
for i,r in records.items():
    assert '['+r['title']+']('+r['url']+') — '+r['medium'] in key
review=key.split('## Teacher review\n')[1]
held=set(re.findall(match,review))
assert len(held)==receipt['review'] and {'446081','469960'}<=held
learners=re.findall(match,hunt)
assert len(set(learners))==len(learners)==receipt['pairs']*2>=4
assert set(learners).isdisjoint(held)
assert learners==[str(i) for pair in receipt['comparisons'] for i in pair]
if mode=='prep':
    assert 'OIL' in next(x for x in key.splitlines() if '/435809)' in x)
    assert '39666 · CERAMIC' in key
    assert 'model predictions' in key
else:
    run=read(base/'inference.json')
    assert run['revision']==read(here/'weights-metadata.json')['sha']
    assert [str(r['id']) for r in run['outputs']]==list(records)
    assert all(str(r['id']) in held for r in run['outputs'] if r['label'] in ('REVIEW', None))
    assert any(r['label'] for r in run['outputs'])
result=dict(at=datetime.datetime.now(datetime.timezone.utc).isoformat(),mode=mode,verified_credits=len(records),review=len(held),pairs=len(learners)//2,used=len(learners),reserved=len(records)-len(held)-len(learners),model_output_audited=mode=='inference')
print(json.dumps(result,indent=2))
