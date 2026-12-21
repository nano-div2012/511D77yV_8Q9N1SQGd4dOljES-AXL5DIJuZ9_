const accountBox=document.getElementById("account-info");
const projectBox=document.getElementById("project-info");
function row(label,value){const item=document.createElement("div");item.className="info-row";const key=document.createElement("div");key.className="info-label";key.textContent=label;const content=document.createElement("div");content.className="info-value";if(value instanceof Node)content.append(value);else content.textContent=String(value??"—");item.append(key,content);return item;}
function empty(box,message){const p=document.createElement("p");p.className="empty";p.textContent=message;box.replaceChildren(p);}
function websimCall(name){return Promise.race([Promise.resolve().then(()=>{const own=window.websim?.[name];if(typeof own==="function")return own.call(window.websim);const parent=window.parent?.websim?.[name];return typeof parent==="function"?parent.call(window.parent.websim):null;}).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),2500))]);}
async function load(){
  try{
    const [user,project,creator]=await Promise.all([
      websimCall("getUser"),
      websimCall("getCurrentProject"),
      websimCall("getCreator"),
    ]);
    if(user){
      const username=String(user.username||"").replace(/^@/,"");
      const avatarUrl=user.avatar_url||`https://images.websim.com/avatar/${encodeURIComponent(username)}`;
      const headerUsername=document.getElementById("header-username");if(headerUsername)headerUsername.textContent=username?`@${username}`:"Websim";
      document.getElementById("sidebar-username").textContent=username||"Websim";
      const headerAvatar=document.getElementById("header-avatar");if(headerAvatar)headerAvatar.src=avatarUrl;
      document.getElementById("sidebar-avatar").src=avatarUrl;
      document.getElementById("sidebar-profile").href=username?`https://websim.com/@${encodeURIComponent(username)}`:"https://websim.com/";
      accountBox.replaceChildren(row("Display Name",username||"Websim user"),row("Username",username?`@${username}`:"—"),row("Websim User ID",user.id||"—"));
    }else empty(accountBox,"No signed-in Websim account detected.");
    if(project){
      const details=[row("Project",project.title||"Untitled project"),row("Project ID",project.id||"—")];
      if(project.description)details.push(row("Description",project.description));
      if(creator){const link=document.createElement("a");link.href=`https://websim.com/@${encodeURIComponent(creator.username)}`;link.textContent=`@${creator.username}`;details.push(row("Creator",link));}
      projectBox.replaceChildren(...details);
    }else empty(projectBox,"Project details are unavailable.");
  }catch(error){
    console.error("Could not load Websim settings information",error);
    empty(accountBox,"Account information is unavailable.");
    empty(projectBox,"Project information is unavailable.");
  }
}
load();
