"""Retrieve only CC0 collection facts, never fetch any image or private source."""
import concurrent.futures,datetime,json,urllib.request,time
from pathlib import Path
ids=[1,436535,437853,435882,435809,459055,449536,544320,205485,316945,248466,247008,50353,39666,452160,464119,469960,501788,751213,466123,10351,446081,451334,547802]
root=Path(__file__).resolve().parent
def fetch(id):
    url='https://collectionapi.metmuseum.org/public/collection/v1/objects/'+str(id)
    try:
        time.sleep(0.25)
        with urllib.request.urlopen(url,timeout=18) as r: src=json.load(r)
        if src['objectID']!=id or not src['title'] or not src['objectURL'].startswith('https://www.metmuseum.org/art/collection/search/'):raise ValueError('metadata')
        return {'id':id, 'title':src['title'],'medium':src['medium'], 'url':src['objectURL'],'source':url}
    except Exception as err: return {'id':id,'problem':str(err)}
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex: results=list(ex.map(fetch,ids))
    for r in results: print(r['id'], r.get('medium',r.get('problem'))[:150])
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    name='met-'+stamp[:19].replace(':','')+'.json'
    with (root/name).open('x') as out:json.dump({'utc':stamp,'records':results},out,indent=2,ensure_ascii=False)
