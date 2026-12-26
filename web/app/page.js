const PIONEER = 'https://whop.com/checkout/plan_n2uiwphhI5YG7';
const STARTER = 'https://whop.com/checkout/plan_IkWmnOwW1ShYY';
const PRO = 'https://whop.com/checkout/plan_SrqGnbkktuOUc';
const BOT = 'https://t.me/N3mak_bot';
const PLAYGROUND = '/playground';
const DOCS = '/docs';

export const metadata = {
  title: 'N3mak AI Gateway — OpenAI-compatible API from $3',
  description: 'One API endpoint for AI models. Pioneer is $3 one-time, with up to 200 requests/day. Key delivered through Telegram within a few hours after confirmed payment.',
};

export default function HomePage() {
  return (
    <main style={{margin:0,fontFamily:'system-ui,sans-serif',background:'#0B1220',color:'#fff',minHeight:'100vh'}}>
      <div style={{maxWidth:760,margin:'0 auto',padding:'40px 20px'}}>
        <div style={{background:'#0F1B2D',border:'2px solid #F5C451',borderRadius:20,padding:28}}>
          <p style={{color:'#F5C451',fontWeight:800,letterSpacing:1,margin:'0 0 10px'}}>N3MAK DEVELOPER API</p>
          <h1 style={{fontSize:'2.25rem',lineHeight:1.15,margin:'0 0 14px'}}>One AI API. Start for $3.</h1>
          <p style={{color:'#CBD5E1',lineHeight:1.7}}>
            Connect your app or Telegram bot to an OpenAI-compatible API endpoint.
            Start with a one-time Pioneer purchase — no recurring subscription.
          </p>

          <div style={{background:'#111F33',border:'1px solid #334155',borderRadius:14,padding:18,margin:'20px 0'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}>
              <h2 style={{fontSize:'1.45rem',margin:0}}>Pioneer</h2>
              <div style={{color:'#F5C451',fontWeight:900,fontSize:'1.8rem'}}>$3 <span style={{fontSize:'.9rem',color:'#CBD5E1'}}>one-time</span></div>
            </div>
            <ul style={{color:'#E2E8F0',lineHeight:1.9,paddingLeft:22}}>
              <li>Up to 200 requests per day</li>
              <li>Up to 5 requests per minute</li>
              <li><code>gpt-oss-20b</code> and <code>llama-3.1-8b</code></li>
              <li>API base: <code>https://n3mak-gateway.n3mak.workers.dev/v1</code></li>
            </ul>
            <a href={PIONEER} style={btn('#F5C451','#1A1203')}>Get Pioneer — $3 one-time</a>
            <p style={{color:'#CBD5E1',fontSize:'.92rem',marginBottom:0}}>
              After confirmed payment, your API key is delivered through @N3mak_bot within a few hours.
            </p>
          </div>

          <a href={PLAYGROUND} style={btn('#00C8B4','#0A0E1C')}>Try the Playground</a>
          <div style={{display:'flex',justifyContent:'center',gap:18,flexWrap:'wrap',margin:'16px 0'}}>
            <a href={DOCS} style={{color:'#93C5FD'}}>API documentation</a>
            <a href={BOT} style={{color:'#93C5FD'}}>Open @N3mak_bot</a>
          </div>

          <details style={{marginTop:18,color:'#CBD5E1'}}>
            <summary style={{cursor:'pointer',fontWeight:700}}>Other plans</summary>
            <a href={STARTER} style={btn('#1E293B','#fff',true)}>Starter — $9 · promo FIRST9 may reduce it to $6</a>
            <a href={PRO} style={btn('#1E293B','#fff',true)}>Pro — $49</a>
          </details>
        </div>
      </div>
    </main>
  );
}

function btn(bg, color, border) {
  return {
    display: 'block',
    textAlign: 'center',
    background: bg,
    color,
    textDecoration: 'none',
    fontWeight: 800,
    padding: 16,
    borderRadius: 12,
    margin: '12px 0',
    border: border ? '1px solid #64748B' : undefined,
  };
}
