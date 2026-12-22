with open('src/main.cjs', 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
for line in lines:
    stripped = line.strip()
    if stripped == "wc.setWebRTCIPHandlingPolicy('disable_non_proxied_udp');":
        new_lines.append(" const a=store?.state?.accounts?.find(acc=>acc.id===accountId);\n")
        new_lines.append(" if(a?.proxy?.enabled){\n  wc.setWebRTCIPHandlingPolicy('disable_non_proxied_udp');\n }else{\n  wc.setWebRTCIPHandlingPolicy('default');\n }\n")
    elif stripped.startswith("ses.setPermissionCheckHandler("):
        new_lines.append(" ses.setDevicePermissionHandler(()=>true);\n")
        new_lines.append(" ses.setPermissionCheckHandler((wc,permission,origin)=>{\n")
        new_lines.append("  if(permission==='notifications')return !!store?.state.prefs.notifications;\n")
        new_lines.append("  const isMedia=['media','microphone','camera','audio-capture'].includes(permission);\n")
        new_lines.append("  if(isMedia){\n")
        new_lines.append("   if(origin.includes('whatsapp.com')||origin.includes('messenger.com')||grants.has(origin+'|media')||grants.has(origin+'|microphone'))return true;\n")
        new_lines.append("  }\n")
        new_lines.append("  return grants.has(origin+'|'+permission);\n")
        new_lines.append(" });\n")
    elif stripped.startswith("ses.setPermissionRequestHandler("):
        new_lines.append(" ses.setPermissionRequestHandler(async(wc,permission,callback,details)=>{\n")
        new_lines.append("  if(permission==='notifications'){callback(!!store?.state.prefs.notifications);return;}\n")
        new_lines.append("  const isMedia=['media','microphone','camera','audio-capture'].includes(permission);\n")
        new_lines.append("  const origin=details.requestingUrl?new URL(details.requestingUrl).origin:'This site';\n")
        new_lines.append("  if(isMedia&&(origin.includes('whatsapp.com')||origin.includes('messenger.com')||grants.has(origin+'|media')||grants.has(origin+'|microphone'))){\n")
        new_lines.append("   grants.add(origin+'|media');grants.add(origin+'|microphone');grants.add(origin+'|camera');grants.add(origin+'|audio-capture');callback(true);return;\n")
        new_lines.append("  }\n")
        new_lines.append("  if(!isMedia&&!['fullscreen','clipboard-sanitized-write','clipboard-read'].includes(permission)){callback(false);return;}\n")
        new_lines.append("  if(permission==='fullscreen'){callback(true);return;}\n")
        new_lines.append("  const {response}=await dialog.showMessageBox(mainWindow,{type:'question',title:'Site permission',message:`Allow ${origin} to use ${isMedia?'your microphone or camera':'the clipboard'}?`,buttons:['Deny','Allow'],defaultId:1,cancelId:0});\n")
        new_lines.append("  const allowed=response===1;\n")
        new_lines.append("  if(allowed){\n")
        new_lines.append("   grants.add(origin+'|'+permission);\n")
        new_lines.append("   if(isMedia){grants.add(origin+'|media');grants.add(origin+'|microphone');grants.add(origin+'|camera');grants.add(origin+'|audio-capture');}\n")
        new_lines.append("  }\n")
        new_lines.append("  callback(allowed);\n")
        new_lines.append(" });\n")
    elif "backgroundThrottling:true" in line:
        new_lines.append(line.replace("backgroundThrottling:true", "backgroundThrottling:false"))
    elif stripped == "mainWindow.contentView.addChildView(view);view.setVisible(false);configureContents(view.webContents,id);":
        new_lines.append(line)
        new_lines.append(" view.webContents.on('focus',()=>{if(mainWindow&&!mainWindow.isDestroyed()){if(mainWindow.isMinimized())mainWindow.restore();if(!mainWindow.isVisible())mainWindow.show();}});\n")
    elif stripped.startswith("handle('notification:show'"):
        new_lines.append(" handle('notification:show',()=>{\n")
        new_lines.append("  if(!store.state.prefs.notifications)throw new Error('Notifications are turned off.');\n")
        new_lines.append("  if(!Notification.isSupported())throw new Error('Desktop notifications are not supported on this system.');\n")
        new_lines.append("  const notif=new Notification({title:'OneAppDock',body:'Your accounts are ready in one workspace.',icon:ICON,silent:!store.state.prefs.sound});\n")
        new_lines.append("  notif.on('click',()=>{if(mainWindow&&!mainWindow.isDestroyed()){if(mainWindow.isMinimized())mainWindow.restore();if(!mainWindow.isVisible())mainWindow.show();mainWindow.focus();}});\n")
        new_lines.append("  notif.show();\n")
        new_lines.append(" });\n")
    elif "app.setAppUserModelId('com.oneappdock.desktop.new');" in line:
        new_lines.append(line.replace("app.setAppUserModelId('com.oneappdock.desktop.new');", "if(!process.windowsStore)app.setAppUserModelId('com.oneappdock.desktop.new');"))
    else:
        new_lines.append(line)

with open('src/main.cjs', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print('Updated src/main.cjs cleanly!')
