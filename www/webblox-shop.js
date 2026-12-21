(() => {
  if (window.__webbloxShopReady) return;
  window.__webbloxShopReady = true;
  const style = document.createElement("style");
  style.textContent = `
    .shop-overlay { position: fixed; inset: 0; background: rgba(20,22,26,.55); display: flex; align-items: center; justify-content: center; z-index: 2000; padding: 16px; overflow-y: auto; }
    .shop-overlay[hidden] { display: none; }
    .shop-overlay .webblox-insufficient-modal { width: min(400px, 100%); margin: auto; color: #393b3d; background: #fff; border: 1px solid rgba(0,0,0,.2); border-radius: 6px; box-shadow: 0 5px 15px rgba(0,0,0,.5); font: 14px/1.428 'HCo Gotham SSm', Arial, sans-serif; }
    .shop-overlay .webblox-insufficient-modal .modal-header { min-height: 20px; padding: 15px; border-bottom: 1px solid #e5e5e5; }
    .shop-overlay .webblox-insufficient-modal .modal-title { margin: 0; color: #393b3d; font: 700 18px/1.428 'HCo Gotham SSm', Arial, sans-serif; }
    .shop-overlay .webblox-insufficient-modal .modal-body { position: relative; padding: 15px; text-align: center; }
    .shop-overlay .webblox-insufficient-modal .modal-message { margin: 0 0 14px; font-size: 16px; }
    .shop-overlay .webblox-insufficient-modal .text-robux { font-weight: 700; }
    .shop-overlay .webblox-insufficient-modal .icon-robux-16x16 { display: inline-block; width: 16px; height: 16px; margin: 0 2px -3px; background: url('data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4NCjxzdmcgd2lkdGg9IjU2cHgiIGhlaWdodD0iODRweCIgdmlld0JveD0iMCAwIDU2IDg0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPg0KICAgIDwhLS0gR2VuZXJhdG9yOiBza2V0Y2h0b29sIDU4ICgxMDEwMTApIC0gaHR0cHM6Ly9za2V0Y2guY29tIC0tPg0KICAgIDx0aXRsZT4zNUExQzE1OC05MUNDLTQwMTQtQTkyQS0xQ0Q2RjNFNUREMzNAMS4wMHg8L3RpdGxlPg0KICAgIDxkZXNjPkNyZWF0ZWQgd2l0aCBza2V0Y2h0b29sLjwvZGVzYz4NCiAgICA8ZGVmcz4NCiAgICAgICAgPGxpbmVhckdyYWRpZW50IHgxPSI1MCUiIHkxPSIzLjY0NzEwMTcyJSIgeDI9IjUwJSIgeTI9IjEwMCUiIGlkPSJsaW5lYXJHcmFkaWVudC0xIj4NCiAgICAgICAgICAgIDxzdG9wIHN0b3AtY29sb3I9IiNFRURGQTIiIG9mZnNldD0iMCUiPjwvc3RvcD4NCiAgICAgICAgICAgIDxzdG9wIHN0b3AtY29sb3I9IiNBOTkzNUEiIG9mZnNldD0iNTguODUzODgxJSI+PC9zdG9wPg0KICAgICAgICAgICAgPHN0b3Agc3RvcC1jb2xvcj0iI0ZFRTNBNSIgb2Zmc2V0PSIxMDAlIj48L3N0b3A+DQogICAgICAgIDwvbGluZWFyR3JhZGllbnQ+DQogICAgICAgIDxwYXRoIGQ9Ik0yMy40MDIsMzMuNTc0IEMyNS4wMDksMzQuNTAyIDI2LDM2LjIxOCAyNiwzOC4wNzQgTDI2LDQ1LjkzIEMyNiw0Ny43ODcgMjUuMDA5LDQ5LjUwMiAyMy40MDIsNTAuNDMgTDE2LjU5Nyw1NC4zNTkgQzE0Ljk5LDU1LjI4NyAxMy4wMDksNTUuMjg3IDExLjQwMiw1NC4zNTkgTDQuNTk3LDUwLjQzIEMyLjk5LDQ5LjUwMiAyLDQ3Ljc4NyAyLDQ1LjkzIEwyLDM4LjA3NCBDMiwzNi4yMTggMi45OSwzNC41MDIgNC41OTcsMzMuNTc0IEwxMS40MDIsMjkuNjQ2IEMxMy4wMDksMjguNzE4IDE0Ljk5LDI4LjcxOCAxNi41OTcsMjkuNjQ2IEwyMy40MDIsMzMuNTc0IFogTTEyLjMxMywzMS40MjkgTDUuNjg2LDM1LjI1NSBDNC42NDIsMzUuODU4IDQsMzYuOTcxIDQsMzguMTc3IEw0LDQ1LjgyOCBDNCw0Ny4wMzMgNC42NDIsNDguMTQ3IDUuNjg2LDQ4Ljc1IEwxMi4zMTMsNTIuNTc1IEMxMy4zNTcsNTMuMTc4IDE0LjY0Miw1My4xNzggMTUuNjg2LDUyLjU3NSBMMjIuMzEzLDQ4Ljc1IEMyMy4zNTcsNDguMTQ3IDI0LDQ3LjAzMyAyNCw0NS44MjggTDI0LDM4LjE3NyBDMjQsMzYuOTcxIDIzLjM1NywzNS44NTggMjIuMzEzLDM1LjI1NSBMMTUuNjg2LDMxLjQyOSBDMTQuNjQyLDMwLjgyNiAxMy4zNTcsMzAuODI2IDEyLjMxMywzMS40MjkgTDEyLjMxMywzMS40MjkgWiBNMTUuMzg1LDMzLjU2NyBMMjAuNjE0LDM2LjU4NSBDMjEuNDcxLDM3LjA4IDIyLDM3Ljk5NSAyMiwzOC45ODYgTDIyLDQ1LjAyMyBDMjIsNDYuMDEzIDIxLjQ3MSw0Ni45MjggMjAuNjE0LDQ3LjQyMyBMMTUuMzg1LDUwLjQ0MiBDMTQuNTI4LDUwLjkzNyAxMy40NzEsNTAuOTM3IDEyLjYxNCw1MC40NDIgTDcuMzg1LDQ3LjQyMyBDNi41MjgsNDYuOTI4IDYsNDYuMDEzIDYsNDUuMDIzIEw2LDM4Ljk4NiBDNiwzNy45OTUgNi41MjgsMzcuMDggNy4zODUsMzYuNTg1IEwxMi42MTQsMzMuNTY3IEMxMy40NzEsMzMuMDcyIDE0LjUyOCwzMy4wNzIgMTUuMzg1LDMzLjU2NyBMMTUuMzg1LDMzLjU2NyBaIE0xMSw0NS4wMDQgTDE3LDQ1LjAwNCBMMTcsMzkuMDA0IEwxMSwzOS4wMDQgTDExLDQ1LjAwNCBaIiBpZD0icGF0aC0yIj48L3BhdGg+DQogICAgICAgIDxmaWx0ZXIgeD0iLTIuMSUiIHk9Ii0xLjklIiB3aWR0aD0iMTA0LjIlIiBoZWlnaHQ9IjEwNy43JSIgZmlsdGVyVW5pdHM9Im9iamVjdEJvdW5kaW5nQm94IiBpZD0iZmlsdGVyLTMiPg0KICAgICAgICAgICAgPGZlT2Zmc2V0IGR4PSIwIiBkeT0iMSIgaW49IlNvdXJjZUFscGhhIiByZXN1bHQ9InNoYWRvd09mZnNldE91dGVyMSI+PC9mZU9mZnNldD4NCiAgICAgICAgICAgIDxmZUNvbG9yTWF0cml4IHZhbHVlcz0iMCAwIDAgMCAwICAgMCAwIDAgMCAwICAgMCAwIDAgMCAwICAwIDAgMCAwLjUgMCIgdHlwZT0ibWF0cml4IiBpbj0ic2hhZG93T2Zmc2V0T3V0ZXIxIj48L2ZlQ29sb3JNYXRyaXg+DQogICAgICAgIDwvZmlsdGVyPg0KICAgICAgICA8ZmlsdGVyIHg9Ii0yLjElIiB5PSItMS45JSIgd2lkdGg9IjEwNC4yJSIgaGVpZ2h0PSIxMDcuNyUiIGZpbHRlclVuaXRzPSJvYmplY3RCb3VuZGluZ0JveCIgaWQ9ImZpbHRlci00Ij4NCiAgICAgICAgICAgIDxmZU9mZnNldCBkeD0iMCIgZHk9IjEiIGluPSJTb3VyY2VBbHBoYSIgcmVzdWx0PSJzaGFkb3dPZmZzZXRJbm5lcjEiPjwvZmVPZmZzZXQ+DQogICAgICAgICAgICA8ZmVDb21wb3NpdGUgaW49InNoYWRvd09mZnNldElubmVyMSIgaW4yPSJTb3VyY2VBbHBoYSIgb3BlcmF0b3I9ImFyaXRobWV0aWMiIGsyPSItMSIgazM9IjEiIHJlc3VsdD0ic2hhZG93SW5uZXJJbm5lcjEiPjwvZmVDb21wb3NpdGU+DQogICAgICAgICAgICA8ZmVDb2xvck1hdHJpeCB2YWx1ZXM9IjAgMCAwIDAgMC45OTYwNzg0MzEgICAwIDAgMCAwIDAuOTgwMzkyMTU3ICAgMCAwIDAgMCAwLjc4ODIzNTI5NCAgMCAwIDAgMC41NTE2MjgwNTkgMCIgdHlwZT0ibWF0cml4IiBpbj0ic2hhZG93SW5uZXJJbm5lcjEiPjwvZmVDb2xvck1hdHJpeD4NCiAgICAgICAgPC9maWx0ZXI+DQogICAgPC9kZWZzPg0KICAgIDxnIGlkPSJXZWItU3ByaXRlc2hlZXQiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIiBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPg0KICAgICAgICA8ZyBpZD0icm9idXhfMjhfbGlnaHQiPg0KICAgICAgICAgICAgPHBhdGggZD0iTTIzLjQwMiw1LjU3MSBDMjUuMDA5LDYuNDk5IDI2LDguMjE1IDI2LDEwLjA3MSBMMjYsMTcuOTI3IEMyNiwxOS43ODQgMjUuMDA5LDIxLjQ5OSAyMy40MDIsMjIuNDI3IEwxNi41OTcsMjYuMzU2IEMxNC45OSwyNy4yODQgMTMuMDA5LDI3LjI4NCAxMS40MDIsMjYuMzU2IEw0LjU5NywyMi40MjcgQzIuOTksMjEuNDk5IDIsMTkuNzg0IDIsMTcuOTI3IEwyLDEwLjA3MSBDMiw4LjIxNSAyLjk5LDYuNDk5IDQuNTk3LDUuNTcxIEwxMS40MDIsMS42NDMgQzEzLjAwOSwwLjcxNSAxNC45OSwwLjcxNSAxNi41OTcsMS42NDMgTDIzLjQwMiw1LjU3MSBaIE0xMi4zMTMsMy40MjYgTDUuNjg2LDcuMjUyIEM0LjY0Miw3Ljg1NSA0LDguOTY4IDQsMTAuMTc0IEw0LDE3LjgyNSBDNCwxOS4wMyA0LjY0MiwyMC4xNDQgNS42ODYsMjAuNzQ3IEwxMi4zMTMsMjQuNTcyIEMxMy4zNTcsMjUuMTc1IDE0LjY0MiwyNS4xNzUgMTUuNjg2LDI0LjU3MiBMMjIuMzEzLDIwLjc0NyBDMjMuMzU3LDIwLjE0NCAyNCwxOS4wMyAyNCwxNy44MjUgTDI0LDEwLjE3NCBDMjQsOC45NjggMjMuMzU3LDcuODU1IDIyLjMxMyw3LjI1MiBMMTUuNjg2LDMuNDI2IEMxNC42NDIsMi44MjMgMTMuMzU3LDIuODIzIDEyLjMxMywzLjQyNiBMMTIuMzEzLDMuNDI2IFogTTE1LjM4NSw1LjU2NCBMMjAuNjE0LDguNTgyIEMyMS40NzEsOS4wNzcgMjIsOS45OTIgMjIsMTAuOTgzIEwyMiwxNy4wMiBDMjIsMTguMDEgMjEuNDcxLDE4LjkyNSAyMC42MTQsMTkuNDIgTDE1LjM4NSwyMi40MzkgQzE0LjUyOCwyMi45MzQgMTMuNDcxLDIyLjkzNCAxMi42MTQsMjIuNDM5IEw3LjM4NSwxOS40MiBDNi41MjgsMTguOTI1IDYsMTguMDEgNiwxNy4wMiBMNiwxMC45ODMgQzYsOS45OTIgNi41MjgsOS4wNzcgNy4zODUsOC41ODIgTDEyLjYxNCw1LjU2NCBDMTMuNDcxLDUuMDY5IDE0LjUyOCw1LjA2OSAxNS4zODUsNS41NjQgTDE1LjM4NSw1LjU2NCBaIE0xMSwxNy4wMDEgTDE3LDE3LjAwMSBMMTcsMTEuMDAxIEwxMSwxMS4wMDEgTDExLDE3LjAwMSBaIiBpZD0iRmlsbC0xIiBmaWxsPSIjMzkzQjNEIj48L3BhdGg+DQogICAgICAgICAgICA8cGF0aCBkPSJNMjMuNDAyLDYxLjU3NCBDMjUuMDA5LDYyLjUwMiAyNiw2NC4yMTggMjYsNjYuMDc0IEwyNiw3My45MyBDMjYsNzUuNzg3IDI1LjAwOSw3Ny41MDIgMjMuNDAyLDc4LjQzIEwxNi41OTcsODIuMzU5IEMxNC45OSw4My4yODcgMTMuMDA5LDgzLjI4NyAxMS40MDIsODIuMzU5IEw0LjU5Nyw3OC40MyBDMi45OSw3Ny41MDIgMiw3NS43ODcgMiw3My45MyBMMiw2Ni4wNzQgQzIsNjQuMjE4IDIuOTksNjIuNTAyIDQuNTk3LDYxLjU3NCBMMTEuNDAyLDU3LjY0NiBDMTMuMDA5LDU2LjcxOCAxNC45OSw1Ni43MTggMTYuNTk3LDU3LjY0NiBMMjMuNDAyLDYxLjU3NCBaIE0xMi4zMTMsNTkuNDI5IEw1LjY4Niw2My4yNTUgQzQuNjQyLDYzLjg1OCA0LDY0Ljk3MSA0LDY2LjE3NyBMNCw3My44MjggQzQsNzUuMDMzIDQuNjQyLDc2LjE0NyA1LjY4Niw3Ni43NSBMMTIuMzEzLDgwLjU3NSBDMTMuMzU3LDgxLjE3OCAxNC42NDIsODEuMTc4IDE1LjY4Niw4MC41NzUgTDIyLjMxMyw3Ni43NSBDMjMuMzU3LDc2LjE0NyAyNCw3NS4wMzMgMjQsNzMuODI4IEwyNCw2Ni4xNzcgQzI0LDY0Ljk3MSAyMy4zNTcsNjMuODU4IDIyLjMxMyw2My4yNTUgTDE1LjY4Niw1OS40MjkgQzE0LjY0Miw1OC44MjYgMTMuMzU3LDU4LjgyNiAxMi4zMTMsNTkuNDI5IEwxMi4zMTMsNTkuNDI5IFogTTE1LjM4NSw2MS41NjcgTDIwLjYxNCw2NC41ODUgQzIxLjQ3MSw2NS4wOCAyMiw2NS45OTUgMjIsNjYuOTg2IEwyMiw3My4wMjMgQzIyLDc0LjAxMyAyMS40NzEsNzQuOTI4IDIwLjYxNCw3NS40MjMgTDE1LjM4NSw3OC40NDIgQzE0LjUyOCw3OC45MzcgMTMuNDcxLDc4LjkzNyAxMi42MTQsNzguNDQyIEw3LjM4NSw3NS40MjMgQzYuNTI4LDc0LjkyOCA2LDc0LjAxMyA2LDczLjAyMyBMNiw2Ni45ODYgQzYsNjUuOTk1IDYuNTI4LDY1LjA4IDcuMzg1LDY0LjU4NSBMMTIuNjE0LDYxLjU2NyBDMTMuNDcxLDYxLjA3MiAxNC41MjgsNjEuMDcyIDE1LjM4NSw2MS41NjcgTDE1LjM4NSw2MS41NjcgWiBNMTEsNzMuMDA0IEwxNyw3My4wMDQgTDE3LDY3LjAwNCBMMTEsNjcuMDA0IEwxMSw3My4wMDQgWiIgaWQ9IkZpbGwtMS1Db3B5LTIiIGZpbGw9IiNGRkZGRkYiPjwvcGF0aD4NCiAgICAgICAgICAgIDxnIGlkPSJGaWxsLTEtQ29weSI+DQogICAgICAgICAgICAgICAgPHVzZSBmaWxsPSJibGFjayIgZmlsbC1vcGFjaXR5PSIxIiBmaWx0ZXI9InVybCgjZmlsdGVyLTMpIiB4bGluazpocmVmPSIjcGF0aC0yIj48L3VzZT4NCiAgICAgICAgICAgICAgICA8dXNlIGZpbGw9InVybCgjbGluZWFyR3JhZGllbnQtMSkiIGZpbGwtcnVsZT0iZXZlbm9kZCIgeGxpbms6aHJlZj0iI3BhdGgtMiI+PC91c2U+DQogICAgICAgICAgICAgICAgPHVzZSBmaWxsPSJibGFjayIgZmlsbC1vcGFjaXR5PSIxIiBmaWx0ZXI9InVybCgjZmlsdGVyLTQpIiB4bGluazpocmVmPSIjcGF0aC0yIj48L3VzZT4NCiAgICAgICAgICAgIDwvZz4NCiAgICAgICAgICAgIDxwYXRoIGQ9Ik01MS40MDIsNS41NzEgQzUzLjAwOSw2LjQ5OSA1NCw4LjIxNSA1NCwxMC4wNzEgTDU0LDE3LjkyNyBDNTQsMTkuNzg0IDUzLjAwOSwyMS40OTkgNTEuNDAyLDIyLjQyNyBMNDQuNTk3LDI2LjM1NiBDNDIuOTksMjcuMjg0IDQxLjAwOSwyNy4yODQgMzkuNDAyLDI2LjM1NiBMMzIuNTk3LDIyLjQyNyBDMzAuOTksMjEuNDk5IDMwLDE5Ljc4NCAzMCwxNy45MjcgTDMwLDEwLjA3MSBDMzAsOC4yMTUgMzAuOTksNi40OTkgMzIuNTk3LDUuNTcxIEwzOS40MDIsMS42NDMgQzQxLjAwOSwwLjcxNSA0Mi45OSwwLjcxNSA0NC41OTcsMS42NDMgTDUxLjQwMiw1LjU3MSBaIE00MC4zMTMsMy40MjYgTDMzLjY4Niw3LjI1MiBDMzIuNjQyLDcuODU1IDMyLDguOTY4IDMyLDEwLjE3NCBMMzIsMTcuODI1IEMzMiwxOS4wMyAzMi42NDIsMjAuMTQ0IDMzLjY4NiwyMC43NDcgTDQwLjMxMywyNC41NzIgQzQxLjM1NywyNS4xNzUgNDIuNjQyLDI1LjE3NSA0My42ODYsMjQuNTcyIEw1MC4zMTMsMjAuNzQ3IEM1MS4zNTcsMjAuMTQ0IDUyLDE5LjAzIDUyLDE3LjgyNSBMNTIsMTAuMTc0IEM1Miw4Ljk2OCA1MS4zNTcsNy44NTUgNTAuMzEzLDcuMjUyIEw0My42ODYsMy40MjYgQzQyLjY0MiwyLjgyMyA0MS4zNTcsMi44MjMgNDAuMzEzLDMuNDI2IEw0MC4zMTMsMy40MjYgWiBNNDMuMzg1LDUuNTY0IEw0OC42MTQsOC41ODIgQzQ5LjQ3MSw5LjA3NyA1MCw5Ljk5MiA1MCwxMC45ODMgTDUwLDE3LjAyIEM1MCwxOC4wMSA0OS40NzEsMTguOTI1IDQ4LjYxNCwxOS40MiBMNDMuMzg1LDIyLjQzOSBDNDIuNTI4LDIyLjkzNCA0MS40NzEsMjIuOTM0IDQwLjYxNCwyMi40MzkgTDM1LjM4NSwxOS40MiBDMzQuNTI4LDE4LjkyNSAzNCwxOC4wMSAzNCwxNy4wMiBMMzQsMTAuOTgzIEMzNCw5Ljk5MiAzNC41MjgsOS4wNzcgMzUuMzg1LDguNTgyIEw0MC42MTQsNS41NjQgQzQxLjQ3MSw1LjA2OSA0Mi41MjgsNS4wNjkgNDMuMzg1LDUuNTY0IEw0My4zODUsNS41NjQgWiBNMzksMTcuMDAxIEw0NSwxNy4wMDEgTDQ1LDExLjAwMSBMMzksMTEuMDAxIEwzOSwxNy4wMDEgWiIgaWQ9IkZpbGwtMSIgZmlsbC1vcGFjaXR5PSIwLjUiIGZpbGw9IiMwMDAwMDAiPjwvcGF0aD4NCiAgICAgICAgPC9nPg0KICAgIDwvZz4NCjwvc3ZnPg==') no-repeat 0 0 / 32px 48px; }
    .shop-overlay .webblox-insufficient-modal .modal-thumb { display: block; width: 120px; height: 120px; margin: 4px auto 0; object-fit: contain; background: #f2f2f2; }
    .shop-overlay .webblox-insufficient-modal .modal-footer { display: flex; justify-content: center; gap: 10px; padding: 15px; border-top: 1px solid #e5e5e5; }
    .shop-overlay .webblox-insufficient-modal .modal-footer button { min-width: 120px; min-height: 38px; border: 0; border-radius: 4px; padding: 8px 14px; color: #fff; background: #00a2ff; font: 600 14px 'HCo Gotham SSm', Arial, sans-serif; cursor: pointer; }
    .shop-overlay .webblox-insufficient-modal .modal-footer [data-close] { color: #393b3d; background: #e5e5e5; }
    .shop-card { background: #fff; border: 1px solid #d7dde1; border-radius: 6px; max-width: 420px; width: 100%; padding: 20px; box-shadow: 0 5px 18px rgba(25,35,45,.2); font: 14px/1.45 'HCo Gotham SSm', 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #393b3d; margin: auto; }
    .shop-card h3 { margin: -20px -20px 16px; padding: 13px 18px; border-bottom: 1px solid #e5e5e5; color: #393b3d; font: 700 18px/1.4 'HCo Gotham SSm', Arial, sans-serif; }
    .shop-card .shop-thumb { width: 128px; height: 128px; object-fit: contain; background: #f4f2ee; border-radius: 0; display: block; margin: 0 auto 14px; }
    .shop-card p { margin: 6px 0; font-size: 14px; color: #555; }
    .shop-row { display: flex; gap: 10px; margin: 16px -20px -20px; padding: 14px 20px; justify-content: flex-end; border-top: 1px solid #e5e5e5; }
    .shop-btn { border: 0; border-radius: 4px; padding: 8px 16px; font: 600 14px/1.4 'HCo Gotham SSm', 'Helvetica Neue', Helvetica, Arial, sans-serif; cursor: pointer; transition: background-color .15s ease, box-shadow .15s ease; }
    .shop-btn-primary { background: #00a2ff; color: #fff; }
    .shop-btn-primary:hover { background: #008bd6; }
    .shop-btn-ghost { background: #eef1f3; color: #393b3d; border: 1px solid #c5ccd1; }
    .shop-btn-ghost:hover { background: #e1e7eb; }
    .shop-btn-own { background: #28a745; color: #fff; }
    .shop-btn[disabled] { opacity: .5; cursor: not-allowed; }
    .shop-field { margin-bottom: 12px; }
    .shop-field label { display: block; font: 600 14px/1.4 'HCo Gotham SSm', 'Helvetica Neue', Helvetica, Arial, sans-serif; margin-bottom: 5px; color: #393b3d; }
    .shop-field input:not([type=range]), .shop-field select { width: 100%; min-height: 38px; padding: 7px 10px; border: 1px solid #c5ccd1; border-radius: 4px; background: #fff; color: #393b3d; font: 14px 'HCo Gotham SSm', 'Helvetica Neue', Helvetica, Arial, sans-serif; box-sizing: border-box; }
    .shop-field input[type=file] { padding: 5px; background: #f7f7f7; }
    .shop-field input:focus, .shop-field select:focus, .shop-card textarea:focus { outline: 2px solid rgba(0,162,255,.28); border-color: #00a2ff; }
    .up-card { max-height: calc(100vh - 32px); overflow-y: auto; }
    .shop-card .up-column-title { font-family: 'HCo Gotham SSm', 'Helvetica Neue', Helvetica, Arial, sans-serif; }
    .shop-card .up-settings-panel { border-color: #d7dde1; border-radius: 6px; background: #f2f5f7; }
    .shop-card .upload-preview-wrap canvas, .shop-card .up-canvas-hold canvas, .shop-card .bundle-preview-wrap, .shop-card .bundle-thumb-preview img { border-color: #c3c3c3; border-radius: 4px; }
    .shop-card .up-divider { border-top-color: #e5e5e5; }
    .shop-card .up-settings-panel .up-pos-grid { grid-template-columns: minmax(0,1fr); gap: 9px; }
    .shop-card .up-settings-panel .up-pos-grid label { min-width: 0; }
    .shop-card .up-settings-panel .up-pos-grid label > span { flex: 0 0 48px; }
    .shop-card .up-settings-panel .up-pos-grid input[type=range] { width: 100%; min-width: 0; flex: 1 1 auto; accent-color: #00a2ff; }
    .shop-card .up-settings-panel .up-pos-grid output { flex: 0 0 48px; color: #393b3d; }
    .shop-card input[type=range] { accent-color: #00a2ff; }
    @media (max-width: 680px) { .shop-overlay { align-items: flex-start; padding: 10px; } .shop-card { padding: 16px; } .shop-card h3 { margin: -16px -16px 14px; padding: 12px 16px; } .shop-row { margin: 14px -16px -16px; padding: 12px 16px; } .up-layout { flex-direction: column; } .up-pos-grid, .up-settings-panel .up-pos-grid { grid-template-columns: 1fr; } .up-files { grid-template-columns: 1fr; } }
    .shop-msg { font-size: 13px; min-height: 18px; margin-top: 8px; }
    .shop-msg.ok { color: #28a745; }
    .shop-msg.err { color: #dc3545; }
    .shop-badge { position: absolute; top: 6px; right: 6px; z-index: 2; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; color: #fff; }
    .shop-badge.own { background: #28a745; }
    .shop-badge.free { background: #3a9fe8; }
    .shop-upload-btn { margin-left: 12px; font-size: 13px; font-weight: 600; padding: 6px 12px; border-radius: 0; border: 1px solid #777; color: #60666a; background: linear-gradient(0deg, #e0e0e0 0%, #fff 100%); cursor: pointer; font-family: 'HCo Gotham SSm', Helvetica, Arial, sans-serif; }
    .shop-upload-btn:hover { color: #393b3d; background: linear-gradient(0deg, #cbd8ff 0%, #fff 100%); }
    .shop-upload-btn[hidden] { display: none; }
    .shop-upload-btn-block {
      display: block;
      width: 100%;
      margin: 8px 0 0;
      text-align: center;
      font-family: 'HCo Gotham SSm', Helvetica, Arial, sans-serif;
      font-weight: 400;
      color: #777777;
      border: 1px solid #777777;
      border-radius: 0;
      font-size: 15px;
      background: linear-gradient(0deg, rgba(224,224,224,1) 0%, rgba(255,255,255,1) 100%);
    }
    .shop-upload-btn-block:hover { background: linear-gradient(0deg, rgba(203,216,255,1) 0%, rgba(255,255,255,1) 100%); }
    .upload-preview-wrap { position: relative; text-align: center; margin-bottom: 10px; }
    .upload-preview-wrap canvas { width: 100%; height: auto; background: #f2f0ec; border: 1px solid #c3c3c3; display: block; touch-action: none; }
    .upload-preview-hint { position: absolute; bottom: 6px; left: 0; right: 0; font-size: 11px; color: #888; text-shadow: 0 1px 0 #fff; }
    .up-pos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; margin-bottom: 12px; }
    .up-zoom-row { display: flex; align-items: center; gap: 6px; justify-content: center; margin-top: 8px; }
    .up-zoom-label { font-size: 12px; font-weight: 600; color: #333; margin-right: 2px; }
    .up-zoom-row button { width: 34px; height: 30px; padding: 0; border: 1px solid #3a9fe8; border-radius: 6px; color: #fff; background-color: #3a9fe8; font-size: 18px; font-weight: 700; line-height: 1; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
    .up-zoom-row button:hover { background-color: #2f8fda; }
    .up-zoom-row button:active { background-color: #2877b5; }
    .up-pos-grid label { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: #333; }
    .up-pos-grid input { flex: 1; }
.up-pos-grid output { flex: 0 0 46px; text-align: right; font-variant-numeric: tabular-nums; color: #1a1a2e; font-size: 12px; }
.up-pos-grid output::before { content: ""; }
    .shop-btn-admin-delete { width: 100%; margin-top: 6px; background: #dc3545; color: #fff; }
    .shop-btn-admin-delete:hover { background: #c0392b; }
    .shop-admin-actions { display: flex; gap: 4px; margin-top: 6px; }
    .shop-admin-actions .shop-btn { flex: 1; margin-top: 0; }
    .shop-btn-admin-edit { background: #3b82f6; color: #fff; }
    .shop-btn-admin-edit:hover { background: #2c6fd1; }
    /* Accessory card hover: replicate the Roblox expandable card exactly — the
       white details panel grows over the card while the thumbnail stays on top.
       The admin Edit/Delete buttons stay always visible (they only render for
       admins), so they're easy to find instead of hidden behind a hover. */
    .imageSmall-0-2-126.shop-card-hold, .imageBig-0-2-125.shop-card-hold { position: relative; }
    .shop-card-hold .shop-card-actions { display: flex; gap: 3px; margin-top: 4px; flex-wrap: wrap; position: relative; z-index: 30; background: #fff; padding: 2px; }
    .shop-card-hold .shop-card-actions .shop-btn { flex: 1 1 auto; padding: 3px 5px; font-size: 11px; font-weight: 700; line-height: 1.2; }
    .shop-card-hold:hover > a { position: relative; z-index: 10; }
    .shop-card-hold:hover .overviewDetails-0-2-134 { margin-top: 0; }
    .shop-card-hold:hover .detailsWrapper-0-2-129 { display: block; width: 112px; padding-top: 125px; margin-top: -125px; background: #fff; }
    .shop-card-hold.shop-card-big:hover .detailsWrapper-0-2-129 { width: 152px; padding-top: 165px; margin-top: -165px; }
    .shop-card-hold:hover .shop-card-actions { display: flex; }
    .shop-admin-panel { border: 1px solid #c3c3c3; background: #f7f7f7; padding: 10px 12px; margin-top: 14px; border-radius: 0; }
    .shop-admin-panel h4 { margin: 0 0 8px; font-size: 15px; font-weight: 700; font-family: 'HCo Gotham SSm', system-ui, sans-serif; }
    .shop-restore-row { display: flex; align-items: center; justify-content: space-between; padding: 4px 0; border-top: 1px solid #e2e2e2; font-size: 13px; }
    .shop-restore-row:first-of-type { border-top: 0; }
    /* Hat-editor style upload GUI, but in the catalog's look */
    .up-card { max-width: 620px; }
    .bundle-preview-wrap { height: 280px; margin: 8px 0 0; border: 1px solid #c3c3c3; background: #f2f0ec; }
    .bundle-preview-wrap canvas { width: 100%; height: 100%; display: block; touch-action: none; }
    .bundle-preview-zoom { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 8px 0 14px; }
    .bundle-preview-zoom span { font-size: 12px; font-weight: 600; color: #555; }
    .bundle-preview-zoom button { width: 36px; height: 32px; border: 1px solid #3a9fe8; border-radius: 4px; color: #fff; background: #3a9fe8; font-size: 20px; font-weight: 700; line-height: 1; cursor: pointer; touch-action: manipulation; }
    .bundle-preview-zoom button:active { background: #2877b5; }
    .bundle-thumb-preview { display: flex; align-items: center; gap: 12px; margin: 0 0 14px; }
    .bundle-thumb-preview img { width: 96px; height: 96px; object-fit: contain; background: #f2f0ec; border: 1px solid #c3c3c3; }
    .bundle-thumb-preview img[hidden] { display: none; }
    .bundle-thumb-preview .shop-msg { flex: 1; }
    .bundle-editor-select { margin-bottom: 12px; }
    .bundle-part-editor { border: 1px solid #ddd; padding: 10px; }
    .bundle-part-editor[hidden] { display: none !important; }
    .bundle-slider-grid { display: grid; gap: 8px; }
    .bundle-slider-grid label { display: flex; align-items: center; gap: 8px; margin: 0; }
    .bundle-slider-grid label > span { flex: 0 0 18px; }
    .bundle-slider-grid input[type=range] { flex: 1; min-width: 0; padding: 0; }
    .bundle-slider-grid output { flex: 0 0 52px; text-align: right; font-size: 12px; font-variant-numeric: tabular-nums; }
    .up-layout { display: flex; gap: 16px; margin: 4px 0 14px; }
    .up-preview-col { flex: 1 1 54%; min-width: 0; }
    .up-settings-col { flex: 1 1 46%; min-width: 0; }
    .up-column-title { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 8px; font-size: 16px; font-weight: 700; color: #212529; }
    .up-column-title small { font-size: 11px; font-weight: 400; color: #888; }
    .up-canvas-hold { position: relative; }
    .up-canvas-hold canvas { width: 100%; height: auto; background: #f2f0ec; border: 1px solid #c3c3c3; display: block; touch-action: none; }
    .up-thumb-hold { max-width: 200px; margin: 0 auto; }
    .up-thumb-hold canvas { width: 200px; height: 200px; }
    .up-settings-panel { border: 1px solid #e0e0e0; background: #faf9f7; padding: 12px 12px 8px; }
    .up-settings-panel .shop-field { margin-bottom: 12px; }
    .up-settings-panel .up-pos-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; margin: 0; }
    .up-settings-panel label { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: #333; }
    .up-settings-panel label > span { flex: 0 0 44px; }
    .up-settings-panel select, .up-settings-panel input { flex: 1; }
    .up-divider { border: 0; border-top: 1px solid #e0e0e0; margin: 14px 0; }
    .up-thumb-note { font-size: 11px; color: #888; margin: 2px 0 0; grid-column: 1 / -1; }
    .up-files { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
    .up-files .shop-field { margin-bottom: 12px; }
    .shop-btn[disabled] { opacity: .5; cursor: not-allowed; }
    /* Roblox/aisaka-style Buy Item modal — CSS transplanted verbatim from the
       aisaka item page (styled-jsx). */
    .buyButton-0-2-153 {
      background: linear-gradient(0deg, rgba(0,113,0,1) 0%, rgba(64,193,64,1) 100%);
      font-family: 'HCo Gotham SSm', Arial;
      padding-top: 5px;
      border-color: #007001!important;
      padding-bottom: 5px;
    }
    .buyButton-0-2-153:hover { background: linear-gradient(0deg, rgba(71,232,71,1) 0%, rgba(71,232,71,1) 100%); }
    .continueButton-0-2-155 {
      border: 1px solid #084ea6;
      background: linear-gradient(0deg, rgba(8,79,192,1) 0%, rgba(5,103,234,1) 100%);
      font-family: 'HCo Gotham SSm', Arial;
      padding-top: 5px;
      border-color: #0852b7!important;
      padding-bottom: 5px;
    }
    .continueButton-0-2-155:hover { background: linear-gradient(0deg, rgba(2,73,198,1) 0%, rgba(7,147,253,1) 100%); }
    .cancelButton-0-2-156 {
      border: 1px solid #404041;
      background: linear-gradient(0deg, rgba(69,69,69,1) 0%, rgba(140,140,140,1) 100%);
      font-family: 'HCo Gotham SSm', Arial;
      padding-top: 5px;
      border-color: #565656!important;
      padding-bottom: 5px;
    }
    .cancelButton-0-2-156:hover { background: grey!important; }
    .modalBg-0-2-148 { top: 0; left: 0; width: 100%; height: 100%; z-index: 9999; position: fixed; background: rgba(0,0,0,0.8); }
    .modalWrapper-0-2-149 { width: 400px; border: 1px solid #a3a3a3; height: 250px; margin: 0 auto; margin-top: calc(50vh - 125px); background-color: #e1e1e1; }
    .title-0-2-150 { font-size: 24px; margin-top: 10px; text-align: center; font-weight: 700; }
    .innerSection-0-2-151 { width: 100%; border: 4px solid #e1e1e1; height: 205px; padding: 4px 8px; background: white; }
    .footerText-0-2-152 { color: grey; font-size: 12px; margin-top: 14px; text-align: center; font-weight: 600; margin-bottom: 0; }
    .purchaseText-0-2-218 { margin-top: 10px; font-weight: 700; }
    .image-0-2-204 { width: 18px; height: 18px; display: inline-block; vertical-align: middle; background: url("data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiPz4NCjxzdmcgd2lkdGg9IjU2cHgiIGhlaWdodD0iODRweCIgdmlld0JveD0iMCAwIDU2IDg0IiB2ZXJzaW9uPSIxLjEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiPg0KICAgIDwhLS0gR2VuZXJhdG9yOiBza2V0Y2h0b29sIDU4ICgxMDEwMTApIC0gaHR0cHM6Ly9za2V0Y2guY29tIC0tPg0KICAgIDx0aXRsZT4zNUExQzE1OC05MUNDLTQwMTQtQTkyQS0xQ0Q2RjNFNUREMzNAMS4wMHg8L3RpdGxlPg0KICAgIDxkZXNjPkNyZWF0ZWQgd2l0aCBza2V0Y2h0b29sLjwvZGVzYz4NCiAgICA8ZGVmcz4NCiAgICAgICAgPGxpbmVhckdyYWRpZW50IHgxPSI1MCUiIHkxPSIzLjY0NzEwMTcyJSIgeDI9IjUwJSIgeTI9IjEwMCUiIGlkPSJsaW5lYXJHcmFkaWVudC0xIj4NCiAgICAgICAgICAgIDxzdG9wIHN0b3AtY29sb3I9IiNFRURGQTIiIG9mZnNldD0iMCUiPjwvc3RvcD4NCiAgICAgICAgICAgIDxzdG9wIHN0b3AtY29sb3I9IiNBOTkzNUEiIG9mZnNldD0iNTguODUzODgxJSI+PC9zdG9wPg0KICAgICAgICAgICAgPHN0b3Agc3RvcC1jb2xvcj0iI0ZFRTNBNSIgb2Zmc2V0PSIxMDAlIj48L3N0b3A+DQogICAgICAgIDwvbGluZWFyR3JhZGllbnQ+DQogICAgICAgIDxwYXRoIGQ9Ik0yMy40MDIsMzMuNTc0IEMyNS4wMDksMzQuNTAyIDI2LDM2LjIxOCAyNiwzOC4wNzQgTDI2LDQ1LjkzIEMyNiw0Ny43ODcgMjUuMDA5LDQ5LjUwMiAyMy40MDIsNTAuNDMgTDE2LjU5Nyw1NC4zNTkgQzE0Ljk5LDU1LjI4NyAxMy4wMDksNTUuMjg3IDExLjQwMiw1NC4zNTkgTDQuNTk3LDUwLjQzIEMyLjk5LDQ5LjUwMiAyLDQ3Ljc4NyAyLDQ1LjkzIEwyLDM4LjA3NCBDMiwzNi4yMTggMi45OSwzNC41MDIgNC41OTcsMzMuNTc0IEwxMS40MDIsMjkuNjQ2IEMxMy4wMDksMjguNzE4IDE0Ljk5LDI4LjcxOCAxNi41OTcsMjkuNjQ2IEwyMy40MDIsMzMuNTc0IFogTTEyLjMxMywzMS40MjkgTDUuNjg2LDM1LjI1NSBDNC42NDIsMzUuODU4IDQsMzYuOTcxIDQsMzguMTc3IEw0LDQ1LjgyOCBDNCw0Ny4wMzMgNC42NDIsNDguMTQ3IDUuNjg2LDQ4Ljc1IEwxMi4zMTMsNTIuNTc1IEMxMy4zNTcsNTMuMTc4IDE0LjY0Miw1My4xNzggMTUuNjg2LDUyLjU3NSBMMjIuMzEzLDQ4Ljc1IEMyMy4zNTcsNDguMTQ3IDI0LDQ3LjAzMyAyNCw0NS44MjggTDI0LDM4LjE3NyBDMjQsMzYuOTcxIDIzLjM1NywzNS44NTggMjIuMzEzLDM1LjI1NSBMMTUuNjg2LDMxLjQyOSBDMTQuNjQyLDMwLjgyNiAxMy4zNTcsMzAuODI2IDEyLjMxMywzMS40MjkgTDEyLjMxMywzMS40MjkgWiBNMTUuMzg1LDMzLjU2NyBMMjAuNjE0LDM2LjU4NSBDMjEuNDcxLDM3LjA4IDIyLDM3Ljk5NSAyMiwzOC45ODYgTDIyLDQ1LjAyMyBDMjIsNDYuMDEzIDIxLjQ3MSw0Ni45MjggMjAuNjE0LDQ3LjQyMyBMMTUuMzg1LDUwLjQ0MiBDMTQuNTI4LDUwLjkzNyAxMy40NzEsNTAuOTM3IDEyLjYxNCw1MC40NDIgTDcuMzg1LDQ3LjQyMyBDNi41MjgsNDYuOTI4IDYsNDYuMDEzIDYsNDUuMDIzIEw2LDM4Ljk4NiBDNiwzNy45OTUgNi41MjgsMzcuMDggNy4zODUsMzYuNTg1IEwxMi42MTQsMzMuNTY3IEMxMy40NzEsMzMuMDcyIDE0LjUyOCwzMy4wNzIgMTUuMzg1LDMzLjU2NyBMMTUuMzg1LDMzLjU2NyBaIE0xMSw0NS4wMDQgTDE3LDQ1LjAwNCBMMTcsMzkuMDA0IEwxMSwzOS4wMDQgTDExLDQ1LjAwNCBaIiBpZD0icGF0aC0yIj48L3BhdGg+DQogICAgICAgIDxmaWx0ZXIgeD0iLTIuMSUiIHk9Ii0xLjklIiB3aWR0aD0iMTA0LjIlIiBoZWlnaHQ9IjEwNy43JSIgZmlsdGVyVW5pdHM9Im9iamVjdEJvdW5kaW5nQm94IiBpZD0iZmlsdGVyLTMiPg0KICAgICAgICAgICAgPGZlT2Zmc2V0IGR4PSIwIiBkeT0iMSIgaW49IlNvdXJjZUFscGhhIiByZXN1bHQ9InNoYWRvd09mZnNldE91dGVyMSI+PC9mZU9mZnNldD4NCiAgICAgICAgICAgIDxmZUNvbG9yTWF0cml4IHZhbHVlcz0iMCAwIDAgMCAwICAgMCAwIDAgMCAwICAgMCAwIDAgMCAwICAwIDAgMCAwLjUgMCIgdHlwZT0ibWF0cml4IiBpbj0ic2hhZG93T2Zmc2V0T3V0ZXIxIj48L2ZlQ29sb3JNYXRyaXg+DQogICAgICAgIDwvZmlsdGVyPg0KICAgICAgICA8ZmlsdGVyIHg9Ii0yLjElIiB5PSItMS45JSIgd2lkdGg9IjEwNC4yJSIgaGVpZ2h0PSIxMDcuNyUiIGZpbHRlclVuaXRzPSJvYmplY3RCb3VuZGluZ0JveCIgaWQ9ImZpbHRlci00Ij4NCiAgICAgICAgICAgIDxmZU9mZnNldCBkeD0iMCIgZHk9IjEiIGluPSJTb3VyY2VBbHBoYSIgcmVzdWx0PSJzaGFkb3dPZmZzZXRJbm5lcjEiPjwvZmVPZmZzZXQ+DQogICAgICAgICAgICA8ZmVDb21wb3NpdGUgaW49InNoYWRvd09mZnNldElubmVyMSIgaW4yPSJTb3VyY2VBbHBoYSIgb3BlcmF0b3I9ImFyaXRobWV0aWMiIGsyPSItMSIgazM9IjEiIHJlc3VsdD0ic2hhZG93SW5uZXJJbm5lcjEiPjwvZmVDb21wb3NpdGU+DQogICAgICAgICAgICA8ZmVDb2xvck1hdHJpeCB2YWx1ZXM9IjAgMCAwIDAgMC45OTYwNzg0MzEgICAwIDAgMCAwIDAuOTgwMzkyMTU3ICAgMCAwIDAgMCAwLjc4ODIzNTI5NCAgMCAwIDAgMC41NTE2MjgwNTkgMCIgdHlwZT0ibWF0cml4IiBpbj0ic2hhZG93SW5uZXJJbm5lcjEiPjwvZmVDb2xvck1hdHJpeD4NCiAgICAgICAgPC9maWx0ZXI+DQogICAgPC9kZWZzPg0KICAgIDxnIGlkPSJXZWItU3ByaXRlc2hlZXQiIHN0cm9rZT0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIxIiBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPg0KICAgICAgICA8ZyBpZD0icm9idXhfMjhfbGlnaHQiPg0KICAgICAgICAgICAgPHBhdGggZD0iTTIzLjQwMiw1LjU3MSBDMjUuMDA5LDYuNDk5IDI2LDguMjE1IDI2LDEwLjA3MSBMMjYsMTcuOTI3IEMyNiwxOS43ODQgMjUuMDA5LDIxLjQ5OSAyMy40MDIsMjIuNDI3IEwxNi41OTcsMjYuMzU2IEMxNC45OSwyNy4yODQgMTMuMDA5LDI3LjI4NCAxMS40MDIsMjYuMzU2IEw0LjU5NywyMi40MjcgQzIuOTksMjEuNDk5IDIsMTkuNzg0IDIsMTcuOTI3IEwyLDEwLjA3MSBDMiw4LjIxNSAyLjk5LDYuNDk5IDQuNTk3LDUuNTcxIEwxMS40MDIsMS42NDMgQzEzLjAwOSwwLjcxNSAxNC45OSwwLjcxNSAxNi41OTcsMS42NDMgTDIzLjQwMiw1LjU3MSBaIE0xMi4zMTMsMy40MjYgTDUuNjg2LDcuMjUyIEM0LjY0Miw3Ljg1NSA0LDguOTY4IDQsMTAuMTc0IEw0LDE3LjgyNSBDNCwxOS4wMyA0LjY0MiwyMC4xNDQgNS42ODYsMjAuNzQ3IEwxMi4zMTMsMjQuNTcyIEMxMy4zNTcsMjUuMTc1IDE0LjY0MiwyNS4xNzUgMTUuNjg2LDI0LjU3MiBMMjIuMzEzLDIwLjc0NyBDMjMuMzU3LDIwLjE0NCAyNCwxOS4wMyAyNCwxNy44MjUgTDI0LDEwLjE3NCBDMjQsOC45NjggMjMuMzU3LDcuODU1IDIyLjMxMyw3LjI1MiBMMTUuNjg2LDMuNDI2IEMxNC42NDIsMi44MjMgMTMuMzU3LDIuODIzIDEyLjMxMywzLjQyNiBMMTIuMzEzLDMuNDI2IFogTTE1LjM4NSw1LjU2NCBMMjAuNjE0LDguNTgyIEMyMS40NzEsOS4wNzcgMjIsOS45OTIgMjIsMTAuOTgzIEwyMiwxNy4wMiBDMjIsMTguMDEgMjEuNDcxLDE4LjkyNSAyMC42MTQsMTkuNDIgTDE1LjM4NSwyMi40MzkgQzE0LjUyOCwyMi45MzQgMTMuNDcxLDIyLjkzNCAxMi42MTQsMjIuNDM5IEw3LjM4NSwxOS40MiBDNi41MjgsMTguOTI1IDYsMTguMDEgNiwxNy4wMiBMNiwxMC45ODMgQzYsOS45OTIgNi41MjgsOS4wNzcgNy4zODUsOC41ODIgTDEyLjYxNCw1LjU2NCBDMTMuNDcxLDUuMDY5IDE0LjUyOCw1LjA2OSAxNS4zODUsNS41NjQgTDE1LjM4NSw1LjU2NCBaIE0xMSwxNy4wMDEgTDE3LDE3LjAwMSBMMTcsMTEuMDAxIEwxMSwxMS4wMDEgTDExLDE3LjAwMSBaIiBpZD0iRmlsbC0xIiBmaWxsPSIjMzkzQjNEIj48L3BhdGg+DQogICAgICAgICAgICA8cGF0aCBkPSJNMjMuNDAyLDYxLjU3NCBDMjUuMDA5LDYyLjUwMiAyNiw2NC4yMTggMjYsNjYuMDc0IEwyNiw3My45MyBDMjYsNzUuNzg3IDI1LjAwOSw3Ny41MDIgMjMuNDAyLDc4LjQzIEwxNi41OTcsODIuMzU5IEMxNC45OSw4My4yODcgMTMuMDA5LDgzLjI4NyAxMS40MDIsODIuMzU5IEw0LjU5Nyw3OC40MyBDMi45OSw3Ny41MDIgMiw3NS43ODcgMiw3My45MyBMMiw2Ni4wNzQgQzIsNjQuMjE4IDIuOTksNjIuNTAyIDQuNTk3LDYxLjU3NCBMMTEuNDAyLDU3LjY0NiBDMTMuMDA5LDU2LjcxOCAxNC45OSw1Ni43MTggMTYuNTk3LDU3LjY0NiBMMjMuNDAyLDYxLjU3NCBaIE0xMi4zMTMsNTkuNDI5IEw1LjY4Niw2My4yNTUgQzQuNjQyLDYzLjg1OCA0LDY0Ljk3MSA0LDY2LjE3NyBMNCw3My44MjggQzQsNzUuMDMzIDQuNjQyLDc2LjE0NyA1LjY4Niw3Ni43NSBMMTIuMzEzLDgwLjU3NSBDMTMuMzU3LDgxLjE3OCAxNC42NDIsODEuMTc4IDE1LjY4Niw4MC41NzUgTDIyLjMxMyw3Ni43NSBDMjMuMzU3LDc2LjE0NyAyNCw3NS4wMzMgMjQsNzMuODI4IEwyNCw2Ni4xNzcgQzI0LDY0Ljk3MSAyMy4zNTcsNjMuODU4IDIyLjMxMyw2My4yNTUgTDE1LjY4Niw1OS40MjkgQzE0LjY0Miw1OC44MjYgMTMuMzU3LDU4LjgyNiAxMi4zMTMsNTkuNDI5IEwxMi4zMTMsNTkuNDI5IFogTTE1LjM4NSw2MS41NjcgTDIwLjYxNCw2NC41ODUgQzIxLjQ3MSw2NS4wOCAyMiw2NS45OTUgMjIsNjYuOTg2IEwyMiw3My4wMjMgQzIyLDc0LjAxMyAyMS40NzEsNzQuOTI4IDIwLjYxNCw3NS40MjMgTDE1LjM4NSw3OC40NDIgQzE0LjUyOCw3OC45MzcgMTMuNDcxLDc4LjkzNyAxMi42MTQsNzguNDQyIEw3LjM4NSw3NS40MjMgQzYuNTI4LDc0LjkyOCA2LDc0LjAxMyA2LDczLjAyMyBMNiw2Ni45ODYgQzYsNjUuOTk1IDYuNTI4LDY1LjA4IDcuMzg1LDY0LjU4NSBMMTIuNjE0LDYxLjU2NyBDMTMuNDcxLDYxLjA3MiAxNC41MjgsNjEuMDcyIDE1LjM4NSw2MS41NjcgTDE1LjM4NSw2MS41NjcgWiBNMTEsNzMuMDA0IEwxNyw3My4wMDQgTDE3LDY3LjAwNCBMMTEsNjcuMDA0IEwxMSw3My4wMDQgWiIgaWQ9IkZpbGwtMS1Db3B5LTIiIGZpbGw9IiNGRkZGRkYiPjwvcGF0aD4NCiAgICAgICAgICAgIDxnIGlkPSJGaWxsLTEtQ29weSI+DQogICAgICAgICAgICAgICAgPHVzZSBmaWxsPSJibGFjayIgZmlsbC1vcGFjaXR5PSIxIiBmaWx0ZXI9InVybCgjZmlsdGVyLTMpIiB4bGluazpocmVmPSIjcGF0aC0yIj48L3VzZT4NCiAgICAgICAgICAgICAgICA8dXNlIGZpbGw9InVybCgjbGluZWFyR3JhZGllbnQtMSkiIGZpbGwtcnVsZT0iZXZlbm9kZCIgeGxpbms6aHJlZj0iI3BhdGgtMiI+PC91c2U+DQogICAgICAgICAgICAgICAgPHVzZSBmaWxsPSJibGFjayIgZmlsbC1vcGFjaXR5PSIxIiBmaWx0ZXI9InVybCgjZmlsdGVyLTQpIiB4bGluazpocmVmPSIjcGF0aC0yIj48L3VzZT4NCiAgICAgICAgICAgIDwvZz4NCiAgICAgICAgICAgIDxwYXRoIGQ9Ik01MS40MDIsNS41NzEgQzUzLjAwOSw2LjQ5OSA1NCw4LjIxNSA1NCwxMC4wNzEgTDU0LDE3LjkyNyBDNTQsMTkuNzg0IDUzLjAwOSwyMS40OTkgNTEuNDAyLDIyLjQyNyBMNDQuNTk3LDI2LjM1NiBDNDIuOTksMjcuMjg0IDQxLjAwOSwyNy4yODQgMzkuNDAyLDI2LjM1NiBMMzIuNTk3LDIyLjQyNyBDMzAuOTksMjEuNDk5IDMwLDE5Ljc4NCAzMCwxNy45MjcgTDMwLDEwLjA3MSBDMzAsOC4yMTUgMzAuOTksNi40OTkgMzIuNTk3LDUuNTcxIEwzOS40MDIsMS42NDMgQzQxLjAwOSwwLjcxNSA0Mi45OSwwLjcxNSA0NC41OTcsMS42NDMgTDUxLjQwMiw1LjU3MSBaIE00MC4zMTMsMy40MjYgTDMzLjY4Niw3LjI1MiBDMzIuNjQyLDcuODU1IDMyLDguOTY4IDMyLDEwLjE3NCBMMzIsMTcuODI1IEMzMiwxOS4wMyAzMi42NDIsMjAuMTQ0IDMzLjY4NiwyMC43NDcgTDQwLjMxMywyNC41NzIgQzQxLjM1NywyNS4xNzUgNDIuNjQyLDI1LjE3NSA0My42ODYsMjQuNTcyIEw1MC4zMTMsMjAuNzQ3IEM1MS4zNTcsMjAuMTQ0IDUyLDE5LjAzIDUyLDE3LjgyNSBMNTIsMTAuMTc0IEM1Miw4Ljk2OCA1MS4zNTcsNy44NTUgNTAuMzEzLDcuMjUyIEw0My42ODYsMy40MjYgQzQyLjY0MiwyLjgyMyA0MS4zNTcsMi44MjMgNDAuMzEzLDMuNDI2IEw0MC4zMTMsMy40MjYgWiBNNDMuMzg1LDUuNTY0IEw0OC42MTQsOC41ODIgQzQ5LjQ3MSw5LjA3NyA1MCw5Ljk5MiA1MCwxMC45ODMgTDUwLDE3LjAyIEM1MCwxOC4wMSA0OS40NzEsMTguOTI1IDQ4LjYxNCwxOS40MiBMNDMuMzg1LDIyLjQzOSBDNDIuNTI4LDIyLjkzNCA0MS40NzEsMjIuOTM0IDQwLjYxNCwyMi40MzkgTDM1LjM4NSwxOS40MiBDMzQuNTI4LDE4LjkyNSAzNCwxOC4wMSAzNCwxNy4wMiBMMzQsMTAuOTgzIEMzNCw5Ljk5MiAzNC41MjgsOS4wNzcgMzUuMzg1LDguNTgyIEw0MC42MTQsNS41NjQgQzQxLjQ3MSw1LjA2OSA0Mi41MjgsNS4wNjkgNDMuMzg1LDUuNTY0IEw0My4zODUsNS41NjQgWiBNMzksMTcuMDAxIEw0NSwxNy4wMDEgTDQ1LDExLjAwMSBMMzksMTEuMDAxIEwzOSwxNy4wMDEgWiIgaWQ9IkZpbGwtMSIgZmlsbC1vcGFjaXR5PSIwLjUiIGZpbGw9IiMwMDAwMDAiPjwvcGF0aD4NCiAgICAgICAgPC9nPg0KICAgIDwvZz4NCjwvc3ZnPg==") no-repeat 0 0 / 36px 54px; }
    .image-0-2-141 { display: inline-block; width: 16px; height: 16px; vertical-align: middle; background: url("/uploads/catalog-robux-sprite.svg") no-repeat 0 -64px / 32px auto; }
    .prefix-0-2-205 { display: inline-block; padding-right: 2px; }
    .shop-owned-price { opacity: 0.5; }
    .shop-hide-owned { display: block; margin: 8px 0 12px; font-size: 13px; cursor: pointer; user-select: none; }
    .shop-hide-owned input { margin-right: 6px; cursor: pointer; }
    .amount-0-2-206 { color: #060; display: inline-block; font-size: 12px; font-weight: 700; padding-left: 2px; }
    .image-0-2-203 { width: 100%; height: auto; margin: 0 auto; display: block; max-width: 160px; }
    .badPurchaseRow-0-2-157 { margin-top: 70px; }
    .btn-0-2-207 { color: white; border: 1px solid transparent; margin: 0 auto; display: block; padding: 1px 13px 3px 13px; font-size: 20px; text-align: center; font-family: 'HCo Gotham SSm', Arial; font-weight: normal; line-height: normal; user-select: none; }
    .btn-0-2-207:disabled { opacity: 0.5; }
    .shop-msg.err { color: #e27676; }
  `;
  document.head.appendChild(style);

  const DISCORD_URL = "https://discord.gg/fksKkFvmgU";
  let items = [];
  let ownedIds = new Set();
  const publishCatalogOwnership = () => {
    window.__webbloxIsItemOwned = (itemId) => {
      const id = String(itemId ?? "");
      return ownedIds.has(itemId) || ownedIds.has(id) || (id && ownedIds.has(Number(id))) || false;
    };
    window.dispatchEvent(new CustomEvent("webblox:catalog-ownership-ready"));
  };
  let isOwnerUser = false;
  let isAdminUser = false;
  let isOwnerOnly = false;
  const PER_PAGE = 30;
  const CATALOG_CACHE_KEY = "webblox.catalog.items.v1";
  let catalogCacheHydrated = false;
  let currentPage = 1;
  let searchQuery = "";
  let sortKey = "0";
  let activeCategory = "all";
  let hideOwned = false;
  let priceMode = "all";
  let minPrice = null;
  let maxPrice = null;

  const api = (path, opts = {}) => fetch(path, opts).then(async (r) => {
    let body = null;
    try { body = await r.json(); } catch { /* ignore */ }
    if (!r.ok) throw new Error((body && body.error) || `Request failed (${r.status})`);
    return body;
  });

  let userLookupPromise;
  const getUser = () => userLookupPromise ||= Promise.resolve(window.websim?.getUser?.()).then((u) => u || null).catch(() => null);

  // --- Popup plumbing ---
  let overlay = document.getElementById("shop-overlay");
  let disposeOpenBundlePreview = null;
  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "shop-overlay";
    overlay.id = "shop-overlay";
    overlay.hidden = true;
    document.body.appendChild(overlay);
  }
  const showOverlay = (html) => { disposeOpenBundlePreview?.(); disposeOpenBundlePreview = null; overlay.innerHTML = html; overlay.hidden = false; };
  const hideOverlay = () => { disposeOpenBundlePreview?.(); disposeOpenBundlePreview = null; overlay.hidden = true; overlay.innerHTML = ""; };
  overlay.addEventListener("click", (e) => { if (e.target === overlay) hideOverlay(); });

  const toast = (msg, ok = true) => {
    const el = document.createElement("div");
    el.style.cssText = "position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#212529;color:#fff;padding:10px 18px;border-radius:8px;font:600 14px system-ui;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.3);";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  };

  // --- Card rendering ---
  const gridRow = document.querySelector("#catalog-shop-runtime .item-cards-stackable") || document.querySelector(".item-cards-stackable");

  function isImageUrl(url) {
    if (typeof url !== "string" || !url.length) return false;
    if (/\.(png|jpe?g|webp|gif)(\?|#|$)/i.test(url)) return true;
    // Websim-hosted images (e.g. https://images.websim.com/...) have no file
    // extension but are real images — use them directly as the preview instead
    // of an empty src that gets baked into a base64 render.
    return /^https?:\/\/(images\.websim\.com|.*\.websim\.com)\//i.test(url);
  }

  function thumbnailFor(item) {
    const thumbnail = isImageUrl(item.thumbnail_url) ? item.thumbnail_url : "";
    if (item.category === "bundle") {
      // A bundle's texture_url belongs to one body part; it is not a preview
      // of the complete avatar. Older records may have stored that texture as
      // their thumbnail, so suppress it and let the bundle be re-baked.
      return thumbnail && thumbnail !== item.texture_url ? thumbnail : "";
    }
    return thumbnail || (isImageUrl(item.texture_url) ? item.texture_url : "");
  }

  function cardFor(item, big) {
    const priceText = item.price > 0 ? `${item.price}` : "FREE";
    const owned = ownedIds.has(item.item_id);
    const priceHtml = owned
      ? `<div><p class="mb-0 shop-owned-price"><span class="image-0-2-141"></span><span class="text-0-2-140">OWNED</span></p></div>`
      : `<div><p class="mb-0"><span class="image-0-2-141"></span><span class="text-0-2-140">${priceText}</span></p></div>`;
    // A mesh-only upload stores the .obj URL as the thumbnail; never feed a
    // non-image into an <img>, or it renders as a broken/invalid preview.
    const imgSrc = thumbnailFor(item);
    const ownerName = String(item.owner_name || "").trim() || "Webblox";
    const imgCls = big ? "imageBig-0-2-125" : "imageSmall-0-2-126";
    const col = document.createElement("li");
    col.className = "list-item item-card shop-item-card";
    col.innerHTML = `
      <div class="${imgCls} shop-card-hold ${big ? "shop-card-big" : ""}">
        <a href="#" class="shop-item" data-id="${item.item_id}">
          <div class="item-card-thumb-container">
            <img class="overlay-0-2-136" alt="Newly Released" style="display:none;">
            <img class="item-card-thumb image-0-2-124 ${imgCls}" src="${imgSrc}" alt="${item.name}" onerror="this.style.display='none';">
          </div>
          <div class="item-card-caption">
            <div class="itemName-0-2-135 item-card-name">${item.name}</div>
            <div class="item-card-price">${priceHtml}</div>
          </div>
        </a>
        <div class="detailsWrapper-0-2-129 ${big ? "detailsLarge-0-2-127" : "detailsSmall-0-2-128"} ">
          <p class="detailsEntry-0-2-133"><span class="detailsKey-0-2-131">Creator: </span><span class="detailsValue-0-2-132">${ownerName}</span></p>
          <p class="detailsEntry-0-2-133"><span class="detailsKey-0-2-131">Updated: </span><span class="detailsValue-0-2-132">now</span></p>
          <p class="detailsEntry-0-2-133"><span class="detailsKey-0-2-131">Sales: </span><span class="detailsValue-0-2-132">0</span></p>
          <p class="detailsEntry-0-2-133"><span class="detailsKey-0-2-131">Favorited: </span><span class="detailsValue-0-2-132">0 times</span></p>
        </div>
        <div class="shop-card-actions">
          ${(item.is_default ? (isOwnerOnly ? `<button class="shop-btn shop-btn-admin-edit" data-eddefault="${item.item_id}">Edit</button>` : "") : `${item.category === "bundle" ? ((isAdminUser || item.can_edit) ? `<button class="shop-btn shop-btn-admin-edit" data-bundle-edit="${item.item_id}">Edit bundle</button>` : "") : (isAdminUser ? `<button class="shop-btn shop-btn-admin-edit" data-edit="${item.item_id}">Edit</button>` : "")}${isAdminUser ? `<button class="shop-btn shop-btn-admin-delete" data-del="${item.item_id}">Delete</button>` : ""}`)}
        </div>
      </div>
      <div style="margin-bottom:0px;"></div>`;
    col.querySelector(".shop-item")?.addEventListener("click", (e) => { e.preventDefault(); openBuy(item); });
    const del = col.querySelector("[data-del]");
    if (del) del.addEventListener("click", async (e) => {
      e.preventDefault(); e.stopPropagation();
      try {
        await api("/api/catalog/delete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: item.item_id }) });
        toast(`Deleted "${item.name}"`);
        await loadCatalog();
      } catch (err) { toast(err.message, false); }
    });
    const edit = col.querySelector("[data-edit]");
    if (edit) edit.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      openEdit(item);
    });
    const bundleEdit = col.querySelector("[data-bundle-edit]");
    if (bundleEdit) bundleEdit.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      openBundleForm(item);
    });
    const edDefault = col.querySelector("[data-eddefault]");
    if (edDefault) edDefault.addEventListener("click", (e) => {
      e.preventDefault(); e.stopPropagation();
      // Built-in hats use the full edit form (with thumbnail preview + Icon
      // rotation) so the owner can re-bake a thumbnail, while the server keeps
      // the in-game mesh/scale/rotation fixed.
      openEdit(item);
    });
    return col;
  }

  function renderCatalog() {
    if (!gridRow) return;
    gridRow.replaceChildren();
    const pageItems = catalogPage();
    // The catalog is an item shop, so keep every server item in the same
    // compact tile layout instead of presenting the first few like game cards.
    for (const item of pageItems) gridRow.appendChild(cardFor(item, false));
  }

  // Apply search + sort to the full item list. Results feed pagination and the
  // grid, so search and sort both filter/sort the shared `items` array.
  function filteredItems() {
    let list = items;
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((i) =>
        (String(i.name || "").toLowerCase().includes(q)) ||
        (String(i.owner_name || "").toLowerCase().includes(q))
      );
    }
    // Catalog shows everything; the named categories narrow the grid.
    if (activeCategory === "faces") {
      list = list.filter((i) => (String(i.category || "") === "face"));
    } else if (activeCategory === "shirts") {
      list = list.filter((i) => (String(i.category || "") === "shirt"));
    } else if (activeCategory === "pants") {
      list = list.filter((i) => (String(i.category || "") === "pants"));
    } else if (activeCategory === "accessories") {
      list = list.filter((i) => {
        const c = String(i.category || "");
        return c === "hat" || c === "hair";
      });
    } else if (activeCategory === "bundles") {
      list = list.filter((i) => String(i.category || "") === "bundle");
    }
    if (hideOwned) {
      list = list.filter((i) => !ownedIds.has(i.item_id));
    }
    if (priceMode === "free") list = list.filter((i) => (Number(i.price) || 0) === 0);
    if (priceMode === "paid") list = list.filter((i) => (Number(i.price) || 0) > 0);
    if (minPrice !== null) list = list.filter((i) => (Number(i.price) || 0) >= minPrice);
    if (maxPrice !== null) list = list.filter((i) => (Number(i.price) || 0) <= maxPrice);
    const sorted = list.slice();
    if (sortKey === "100") sorted.sort((a, b) => (b.favorite_count || 0) - (a.favorite_count || 0));
    else if (sortKey === "101") sorted.sort((a, b) => (b.sale_count || 0) - (a.sale_count || 0));
    else if (sortKey === "3") sorted.sort((a, b) => (b.updated_at || 0) - (a.updated_at || 0));
    else if (sortKey === "4") sorted.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
    else if (sortKey === "5") sorted.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
    return sorted;
  }

  // Slice `items` to the current page (max PER_PAGE) and sync the existing
  // prev/next pagination controls baked into the catalog page markup.
  function catalogPage() {
    const container = document.querySelector(".col-6.col-lg-3.mx-auto");
    const buttons = container ? container.querySelectorAll("button.button-0-2-80") : [];
    const pagePara = container ? container.querySelector("p.mb-0.pl-2.pr-2.text-center") : null;
    const [prev, next] = buttons;
    const list = filteredItems();
    const count = list.length;
    const total = Math.max(1, Math.ceil(count / PER_PAGE));
    if (currentPage > total) currentPage = total;
    if (currentPage < 1) currentPage = 1;
    const start = (currentPage - 1) * PER_PAGE;
    const pageItems = list.slice(start, start + PER_PAGE);
    if (pagePara) pagePara.textContent = `Page ${currentPage} of ${total}`;
    if (prev) {
      prev.disabled = currentPage <= 1;
      prev.onclick = () => { if (currentPage > 1) { currentPage--; renderCatalog(); } };
    }
    if (next) {
      next.disabled = currentPage >= total;
      next.onclick = () => { if (currentPage < total) { currentPage++; renderCatalog(); } };
    }
    return pageItems;
  }

  // --- Buy popup ---
  let openBuyItem = null;
  let currentBalance = 0;
  function openInsufficient(need, item) {
    const needText = Math.max(0, Math.floor(need));
    showOverlay(`
      <div class="webblox-insufficient-modal modal-insufficient-funds" role="dialog" aria-modal="true" aria-labelledby="insufficient-funds-title">
        <div class="modal-header"><h5 class="modal-title" id="insufficient-funds-title">Insufficient Funds</h5></div>
        <div class="modal-body">
          <div class="modal-top-body">
            <p class="modal-message">You need <span class="icon-robux-16x16" aria-hidden="true"></span><span class="text-robux">${needText}</span> more to purchase this item.</p>
            <div class="modal-image-container roblox-item-image"><img class="modal-thumb" alt="${String(item?.name || "Catalog item").replace(/[&<>\"]/g, "")}" src="${thumbnailFor(item || {})}"></div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" data-recharge>Purchase R$</button>
          <button type="button" data-close>Cancel</button>
        </div>
      </div>`);
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    const recharge = overlay.querySelector("[data-recharge]");
    if (recharge) recharge.addEventListener("click", () => {
      hideOverlay();
      // Open the Buy Webbux panel that the navbar pill toggles.
      const trigger = document.querySelector(".settingsIcon-0-2-118") || document.querySelector("#nav-settings") || document.querySelector(".icon-nav-robux");
      if (trigger) trigger.click();
    });
  }

  function openBuy(item) {
    const owned = ownedIds.has(item.item_id);
    const price = Number(item.price) || 0;
    const priceText = price > 0 ? `${price}` : "FREE";
    openBuyItem = item;
    if (owned) {
      showOverlay(`
        <div class="shop-card">
          <h3>${item.name}</h3>
          <img class="shop-thumb" src="${thumbnailFor(item)}" alt="${item.name}">
          <p>You already have this item.</p>
          <div class="shop-row"><button class="shop-btn shop-btn-ghost" data-close>Close</button></div>
        </div>`);
      overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
      return;
    }
    if (price > 0) {
      api("/api/webbux/balance").then((b) => {
        currentBalance = Number(b.webbux) || 0;
        if (currentBalance < price) { openInsufficient(price - currentBalance, item); return; }
        renderBuyModal();
      }).catch(() => renderBuyModal());
    } else {
      renderBuyModal();
    }
  }

  function renderBuyModal() {
    const item = openBuyItem;
    if (!item) return;
    const priceText = Number(item.price) > 0 ? `${Number(item.price)}` : "FREE";
    const afterBalance = `${Math.max(0, Math.floor(currentBalance - (Number(item.price) || 0)))}`;
    showOverlay(`
      <div class="modalBg-0-2-148">
        <div class="modalWrapper-0-2-149">
          <div class="title-0-2-150">Purchase</div>
          <div class="innerSection-0-2-151">
            <div class="row">
              <div class="col-3">
                <img class="image-0-2-203" src="${thumbnailFor(item)}" alt="${item.name}">
              </div>
              <div class="col-9">
                <p class="purchaseText-0-2-218">Would you like to buy the ${item.name} from ${String(item.owner_name || "").trim() || "Webblox"}?</p>
                <p class="shop-msg"></p>
              </div>
            </div>
            <div class="row mt-4">
              <div class="col-12">
                <div class="row">
                  <div class="col-8 offset-2">
                    <div class="row">
                      <div class="col-6"><button type="submit" value="submit" class="btn-0-2-207 buyButton-0-2-153" data-buy title="">Buy ${priceText}</button></div>
                      <div class="col-6"><button type="submit" value="submit" class="btn-0-2-207 cancelButton-0-2-156" data-close title="">Cancel</button></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div class="row">
              <div class="col-12">
                <p class="footerText-0-2-152">Your balance after this transaction will be <span class="prefix-0-2-205"></span><span class="image-0-2-204"></span><span class="amount-0-2-206">${afterBalance}</span> robux.</p>
              </div>
            </div>
          </div>
        </div>
      </div>`);
    const msg = overlay.querySelector(".shop-msg");
    const buyBtn = overlay.querySelector("[data-buy]");
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    buyBtn.addEventListener("click", async () => {
      buyBtn.disabled = true;
      // Don't block on window.websim.getUser(): it can come back undefined in
      // the preview even for a signed-in visitor. The server is the source of
      // truth and returns a clear 401 for anonymous buyers.
      try {
        await api("/api/catalog/buy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: item.item_id }) });
        ownedIds.add(item.item_id);
        publishCatalogOwnership();
        document.getElementById("game-frame")?.contentWindow?.postMessage({ type: "webblox:catalog-updated" }, "*");
        hideOverlay();
        renderCatalog();
        // The buy spent Robux — refresh the navbar counter right away.
        window.dispatchEvent(new CustomEvent("webbux:changed"));
        toast(`You now own ${item.name}!`);
      } catch (err) {
        msg.textContent = err.message;
        msg.className = "shop-msg err";
        buyBtn.disabled = false;
      }
    });
  }

  // --- Owner/UGC upload + admin edit GUI ---
  // One shared form (avatar preview + thumbnail preview + Icon slider) used both
  // to upload a NEW accessory and to let a UGC admin EDIT one already posted
  // (the form is then pre-filled and pre-loaded with the existing hat).
  function openHatForm(item) {
    if (!isAdminUser && !isOwnerUser) return;
    const editing = !!item;
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    // Built-in game hats carry no real offset in the DB (the game uses its own
// fixed transform), so a stored [0,0,0] would bury the hat at the avatar's
// feet in the preview — default those to a head height so they stay visible.
    const offset = (editing && Array.isArray(item.offset))
      ? (item.is_default && !Number(item.offset[1]) ? [0, 1.35, 0] : item.offset)
      : [0, 1.35, 0];
    const rotation = editing && Array.isArray(item.rotation) ? item.rotation : [0, 0, 0];
    const scale = editing ? (Number(item.scale) || 1) : 1;
    showOverlay(`
      <div class="shop-card up-card">
        <h3>${editing ? "Edit accessory" : "Upload accessory"}</h3>
        <div class="up-layout">
          <div class="up-preview-col">
            <div class="up-column-title"><span>Avatar preview</span></div>
            <div class="up-canvas-hold">
              <canvas id="up-preview" width="320" height="320"></canvas>
            </div>
            <div class="up-zoom-row" role="group" aria-label="Camera zoom">
              <span class="up-zoom-label">Zoom</span>
              <button id="up-zoom-out" type="button" title="Zoom out" aria-label="Zoom out">−</button>
              <button id="up-zoom-in" type="button" title="Zoom in" aria-label="Zoom in">+</button>
            </div>
            <div class="up-column-title" style="margin-top:12px;"><span>Thumbnail preview</span></div>
            <div class="up-canvas-hold up-thumb-hold">
              <canvas id="up-thumb-canvas" width="200" height="200"></canvas>
            </div>
          </div>
          <div class="up-settings-col">
            <div class="up-column-title"><span>Hat settings</span></div>
            <div class="up-settings-panel">
              <div class="shop-field"><label>Attach</label>
                <select id="up-attach" value="Head">
                  <option value="Head" ${!editing || item.attach_to === "Head" ? "selected" : ""}>Head</option>
                  <option value="Torso" ${editing && item.attach_to === "Torso" ? "selected" : ""}>Torso</option>
                  <option value="LeftArm" ${editing && item.attach_to === "LeftArm" ? "selected" : ""}>Left arm</option>
                  <option value="RightArm" ${editing && item.attach_to === "RightArm" ? "selected" : ""}>Right arm</option>
                  <option value="LeftLeg" ${editing && item.attach_to === "LeftLeg" ? "selected" : ""}>Left leg</option>
                  <option value="RightLeg" ${editing && item.attach_to === "RightLeg" ? "selected" : ""}>Right leg</option>
                </select>
              </div>
              <div class="up-pos-grid">
                <label><span>X</span><input id="up-x" type="range" min="-4" max="4" step="0.01" value="${offset[0] || 0}"><output id="up-x-value">${offset[0] || 0}</output></label>
                <label><span>Y</span><input id="up-y" type="range" min="-3" max="5" step="0.01" value="${offset[1] != null ? offset[1] : 1.35}"><output id="up-y-value">${offset[1] != null ? offset[1] : 1.35}</output></label>
                <label><span>Z</span><input id="up-z" type="range" min="-4" max="4" step="0.01" value="${offset[2] || 0}"><output id="up-z-value">${offset[2] || 0}</output></label>
                <label><span>Scale</span><input id="up-scale" type="range" min="0.1" max="4" step="0.01" value="${scale}"><output id="up-scale-value">${Number(scale).toFixed(2)}</output></label>
                <label><span>Rot X</span><input id="up-rx" type="range" min="-180" max="180" step="1" value="${rotation[0] || 0}"><output id="up-rx-value">${rotation[0] || 0}°</output></label>
                <label><span>Rot Y</span><input id="up-ry" type="range" min="-180" max="180" step="1" value="${rotation[1] || 0}"><output id="up-ry-value">${rotation[1] || 0}°</output></label>
                <label><span>Rot Z</span><input id="up-rz" type="range" min="-180" max="180" step="1" value="${rotation[2] || 0}"><output id="up-rz-value">${rotation[2] || 0}°</output></label>
                <label><span>Icon</span><input id="up-thumb" type="range" min="-180" max="180" step="1" value="0"><output id="up-thumb-value">0°</output></label>
              </div>
            </div>
          </div>
        </div>
        <hr class="up-divider">
        <div class="up-files">
          <div class="shop-field"><label>Name</label><input id="up-name" maxlength="60" placeholder="My Cool Hat" value="${editing ? esc(item.name) : ""}"></div>
          <div class="shop-field"><label>Price (webbux)</label><input id="up-price" type="number" min="0" step="1" value="${editing ? (Number(item.price) || 0) : 0}" inputmode="numeric"></div>
          <div class="shop-field"><label>Category</label>
            <select id="up-cat"><option value="hat" ${!editing || item.category === "hat" ? "selected" : ""}>Hat</option><option value="hair" ${editing && item.category === "hair" ? "selected" : ""}>Hair</option></select>
          </div>
          <div class="shop-field"><label>Model (.obj)</label><input id="up-model" type="file" accept=".obj,application/octet-stream"></div>
          <div class="shop-field"><label>Texture (image)</label><input id="up-tex" type="file" accept="image/*"></div>
          <div class="shop-field" style="grid-column: 1 / -1;"><label>Material (.mtl, optional)</label><input id="up-mtl" type="file" accept=".mtl,text/plain"></div>
        </div>
        <p class="shop-msg"></p>
        <div class="shop-row">
          <button class="shop-btn shop-btn-ghost" data-close>Cancel</button>
          <button class="shop-btn shop-btn-primary" data-up>${editing ? "Save changes" : "Upload"}</button>
        </div>
      </div>`);
    const msg = overlay.querySelector(".shop-msg");
    const upBtn = overlay.querySelector("[data-up]");
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    const preview = makeUploadPreview(overlay);
    overlay.querySelector("#up-model").addEventListener("change", () => void preview.loadModel());
    overlay.querySelector("#up-tex").addEventListener("change", () => void preview.loadTexture());
    overlay.querySelector("#up-x").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-y").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-z").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-rx").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-ry").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-rz").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-scale").addEventListener("input", () => preview.setPos());
    overlay.querySelector("#up-thumb").addEventListener("input", () => preview.setThumb());
    overlay.querySelector("#up-attach").addEventListener("change", () => preview.setAttach(overlay.querySelector("#up-attach").value));
    // When editing, load the already-posted hat so the previews show it; new
    // model/texture file picks then replace it live. This must wait for the
    // preview's async init() to finish, or the thumbnail clone never gets added
    // and the thumbnail stays empty.
    if (editing) {
      preview.ready.then(async () => {
        preview.setPos();
        await preview.loadExisting(item.mesh_url, item.texture_url);
        // The saved "scale" already includes the mesh-normalization factor
        // (saved = user_scale * norm), so re-loading the raw OBJ recomputes a
        // fresh norm. Rebasing the slider to saved/norm undoes that fold-in,
        // otherwise the hat renders scaled twice — for built-in hats this made
        // the mesh appear tiny/lost.
        preview.rebaseScale(Number(item.scale) || 1);
      }).catch(() => {});
    }
    upBtn.addEventListener("click", async () => {
      const name = overlay.querySelector("#up-name").value.trim();
      const model = overlay.querySelector("#up-model").files[0];
      const tex = overlay.querySelector("#up-tex").files[0];
      const mtl = overlay.querySelector("#up-mtl").files[0];
      const cat = overlay.querySelector("#up-cat").value;
      const price = Math.max(0, Math.floor(Number(overlay.querySelector("#up-price").value) || 0));
      if (!name) { msg.textContent = "Enter a name."; msg.className = "shop-msg err"; return; }
      if (!model && !editing) { msg.textContent = "Choose a .obj model."; msg.className = "shop-msg err"; return; }
      upBtn.disabled = true;
      msg.textContent = editing ? "Saving…" : "Uploading…";
      msg.className = "shop-msg";
      try {
        let meshUrl, texUrl, mtlUrl;
        if (model) meshUrl = await uploadFile("/api/hardcore-hat-upload", "model", model);
        if (tex) texUrl = await uploadFile("/api/hardcore-hat-upload", "texture", tex);
        if (mtl) mtlUrl = await uploadFile("/api/hardcore-hat-upload", "mtl", mtl);
        msg.textContent = "Baking thumbnail…";
        const thumbUrl = await preview.bake();
        const common = {
          name, category: cat, price, attachTo: overlay.querySelector("#up-attach").value,
          offset: preview.state.pos, rotation: preview.state.rot,
          scale: preview.state.scale * (preview.state.norm || 1),
        };
        if (editing) {
          await api("/api/catalog/edit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
            item_id: item.item_id,
            ...common,
            // On edit keep existing files unless a replacement was chosen.
            ...(meshUrl ? { mesh_url: meshUrl } : {}),
            ...(texUrl ? { texture_url: texUrl } : {}),
            ...(mtlUrl ? { mtl_url: mtlUrl } : {}),
            // Only replace the thumbnail when a real hat preview was baked;
            // otherwise the server keeps the item's current thumbnail.
            ...(thumbUrl ? { thumbnail_url: thumbUrl } : {}),
          }) });
          hideOverlay();
          await loadCatalog();
          toast(`"${name}" updated!`);
        } else {
          await api("/api/catalog/add", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
            ...common, mesh_url: meshUrl, texture_url: texUrl, mtl_url: mtlUrl, ...(thumbUrl ? { thumbnail_url: thumbUrl } : {}),
          }) });
          hideOverlay();
          await loadCatalog();
          toast(`"${name}" added to the shop!`);
        }
      } catch (err) {
        msg.textContent = err.message;
        msg.className = "shop-msg err";
        upBtn.disabled = false;
      } finally {
        preview.dispose();
      }
    });
  }
  // --- Upload type chooser ---
  // Clicking "+ Upload item" first asks what kind of item to upload, then opens
  // the matching form (Accessory -> hat editor; Clothing -> simple image, name &
  // price form). For now clothing has no in-game utility, it just registers the
  // item in the catalog.
  function openUpload() {
    if (!isAdminUser && !isOwnerUser) return;
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    showOverlay(`
      <div class="shop-card">
        <h3>What you want to upload</h3>
        <p>Choose the kind of item you'd like to add to the catalog.</p>
        <div class="shop-row" style="justify-content:stretch;gap:12px;">
          <button class="shop-btn shop-btn-primary" data-upload-accessory>Accessory</button>
          <button class="shop-btn shop-btn-primary" data-upload-clothing>Clothing</button>
          <button class="shop-btn shop-btn-primary" data-upload-face>Face</button>
        </div>
        <div class="shop-row"><button class="shop-btn shop-btn-ghost" data-close>Cancel</button></div>
      </div>`);
    overlay.querySelector("[data-upload-accessory]").addEventListener("click", () => openHatForm(null));
    overlay.querySelector("[data-upload-clothing]").addEventListener("click", () => openClothingForm());
    overlay.querySelector("[data-upload-face]").addEventListener("click", () => openClothingForm("face"));
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
  }

  function makeBundlePreview(overlay, parts, existingBundleData = {}) {
    const canvas = overlay.querySelector("#bundle-preview-canvas");
    const partState = new Map(parts.map(([key]) => [key, { file: null, textureFile: null, clearTexture: false, existing: existingBundleData[key] || null, group: null, token: 0, scale: 1, position: [0, 0, 0], rotation: [0, 0, 0], anchor: null }]));
    const tokens = {
      rightArm: ["rightarm", "rightupperarm", "rarm"], leftArm: ["leftarm", "leftupperarm", "larm"],
      head: ["head"], torso: ["torso", "chest"], rightLeg: ["rightleg", "rightupperleg", "rleg"], leftLeg: ["leftleg", "leftupperleg", "lleg"],
    };
    let THREE = null, OBJLoaderClass = null, GLTFLoaderClass = null;
    let renderer = null, scene = null, camera = null, avatar = null, raf = 0, disposed = false;
    let yaw = 0.45, pitch = 0.04, distance = 8.5, fitDistance = 6, drag = null;
    const pointers = new Map();
    const hiddenMeshes = [];
    const hiddenMaterials = [];
    let resizeObserver = null;
    const render = () => {
      if (!renderer || disposed) return;
      const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
      if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
      camera.aspect = width / height; camera.updateProjectionMatrix();
      const target = new THREE.Box3().setFromObject(avatar).getCenter(new THREE.Vector3());
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * distance,
        target.y + Math.sin(pitch) * distance,
        target.z + Math.cos(yaw) * Math.cos(pitch) * distance,
      );
      camera.lookAt(target);
      renderer.render(scene, camera);
      raf = 0;
    };
    const dirty = () => { if (!raf && !disposed) raf = requestAnimationFrame(render); };
    const readText = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || "")); reader.onerror = reject; reader.readAsText(file);
    });
    const readDataUrl = (file) => new Promise((resolve, reject) => {
      const reader = new FileReader(); reader.onload = () => resolve(String(reader.result || "")); reader.onerror = reject; reader.readAsDataURL(file);
    });
    const smoothExistingVertexNormals = (geometry) => {
      const position = geometry.attributes.position;
      if (!position) return;
      const normal = geometry.attributes.normal || new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
      if (!geometry.attributes.normal) geometry.setAttribute("normal", normal);
      const sums = new Map();
      const keyFor = (i) => `${Math.round(position.getX(i) * 1e5)}:${Math.round(position.getY(i) * 1e5)}:${Math.round(position.getZ(i) * 1e5)}`;
      const face = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      const index = geometry.index;
      const count = index ? index.count : position.count;
      for (let i = 0; i + 2 < count; i += 3) {
        const ia = index ? index.getX(i) : i, ib = index ? index.getX(i + 1) : i + 1, ic = index ? index.getX(i + 2) : i + 2;
        a.fromBufferAttribute(position, ia); b.fromBufferAttribute(position, ib); c.fromBufferAttribute(position, ic);
        face.subVectors(c, b).cross(new THREE.Vector3().subVectors(a, b));
        if (!face.lengthSq()) continue;
        for (const vertex of [ia, ib, ic]) {
          const key = keyFor(vertex), sum = sums.get(key) || new THREE.Vector3();
          sum.add(face); sums.set(key, sum);
        }
      }
      for (let i = 0; i < position.count; i += 1) {
        const sum = sums.get(keyFor(i));
        if (sum) { sum.normalize(); normal.setXYZ(i, sum.x, sum.y, sum.z); }
      }
      normal.needsUpdate = true;
    };
    const normalizedName = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    const bodyPartForBone = (name) => {
      const value = normalizedName(name);
      if (value.includes("head")) return "head";
      if (value.includes("torso") || value.includes("chest") || value.includes("spine")) return "torso";
      if (value.includes("left") && (value.includes("arm") || value.includes("hand"))) return "leftArm";
      if (value.includes("right") && (value.includes("arm") || value.includes("hand"))) return "rightArm";
      if (value.includes("left") && (value.includes("leg") || value.includes("foot"))) return "leftLeg";
      if (value.includes("right") && (value.includes("leg") || value.includes("foot"))) return "rightLeg";
      return null;
    };
    const splitAvatarBodyMesh = (mesh) => {
      if (mesh.userData.bundlePreviewSegmented || !mesh.skeleton) return;
      const source = mesh.geometry;
      const skinIndex = source.attributes.skinIndex, skinWeight = source.attributes.skinWeight;
      const pos = source.attributes.position;
      if (!skinIndex || !skinWeight || !pos) return;
      const geometry = source.index ? source.toNonIndexed() : source.clone();
      const indices = geometry.attributes.skinIndex, weights = geometry.attributes.skinWeight;
      const order = ["head", "torso", "leftArm", "rightArm", "leftLeg", "rightLeg"];
      const materialSource = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const partMaterials = order.map((part) => {
        const material = materialSource.clone();
        material.userData = { ...materialSource.userData, bundlePreviewBodyPart: part, bundlePreviewOriginalVisible: materialSource.visible !== false };
        return material;
      });
      geometry.clearGroups();
      let runPart = null, runStart = 0, runCount = 0;
      const flush = () => {
        if (!runPart || !runCount) return;
        geometry.addGroup(runStart, runCount, order.indexOf(runPart));
      };
      const bonePart = (boneIndex) => bodyPartForBone(mesh.skeleton.bones[boneIndex]?.name);
      for (let start = 0; start + 2 < indices.count; start += 3) {
        const votes = new Map();
        for (let vertex = start; vertex < start + 3; vertex++) {
          for (let influence = 0; influence < 4; influence++) {
            const weight = weights.getComponent(vertex, influence);
            const part = weight > 0 ? bonePart(indices.getComponent(vertex, influence)) : null;
            if (part) votes.set(part, (votes.get(part) || 0) + weight);
          }
        }
        let part = "torso", max = -1;
        for (const [candidate, weight] of votes) if (weight > max) { part = candidate; max = weight; }
        if (part !== runPart) { flush(); runPart = part; runStart = start; runCount = 3; }
        else runCount += 3;
      }
      flush();
      mesh.geometry = geometry;
      mesh.material = partMaterials;
      mesh.userData.bundlePreviewSegmented = true;
      source.dispose();
    };
    const findBone = (key) => {
      let found = null;
      const lookFor = tokens[key] || [];
      avatar?.traverse((node) => {
        if (found || !node.isBone) return;
        const name = normalizedName(node.name);
        if (lookFor.some((token) => name.includes(token)) && !name.includes("end")) found = node;
      });
      return found;
    };
    const readPartCenter = (key, bone) => {
      if (!avatar || !bone) return new THREE.Vector3();
      avatar.updateMatrixWorld(true);
      let body = null;
      avatar.traverse((node) => {
        if (body || !node.isMesh) return;
        const materials = Array.isArray(node.material) ? node.material : [node.material];
        if (materials.some((material) => material?.userData?.bundlePreviewBodyPart === key)) body = node;
      });
      if (!body) return new THREE.Vector3();
      const partIndices = new Set();
      (Array.isArray(body.material) ? body.material : [body.material]).forEach((material, index) => {
        if (material?.userData?.bundlePreviewBodyPart === key) partIndices.add(index);
      });
      const bounds = new THREE.Box3().makeEmpty();
      const geometry = body.geometry, index = geometry.index;
      const position = geometry.attributes.position;
      for (const group of geometry.groups) {
        if (!partIndices.has(group.materialIndex)) continue;
        for (let i = group.start; i < Math.min(group.start + group.count, index?.count || position.count); i += 1) {
          const vertex = index ? index.getX(i) : i;
          const point = new THREE.Vector3();
          if (body.isSkinnedMesh) body.getVertexPosition(vertex, point);
          else point.fromBufferAttribute(position, vertex);
          body.localToWorld(point);
          bounds.expandByPoint(point);
        }
      }
      const world = bounds.isEmpty() ? new THREE.Vector3() : bounds.getCenter(new THREE.Vector3());
      return bone.worldToLocal(world);
    };
    const removePartGroup = (state) => {
      if (!state.group) return;
      state.group.traverse((node) => {
        if (node.isMesh) {
          node.geometry?.dispose?.();
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          materials.forEach((material) => { material?.map?.dispose?.(); material?.dispose?.(); });
        }
      });
      state.group.parent?.remove(state.group);
      state.group = null;
    };
    const update = async (key) => {
      const state = partState.get(key);
      if (!state || !THREE || !avatar) return;
      state.file = overlay.querySelector(`[data-bundle-mesh="${key}"]`).files[0] || null;
      state.textureFile = overlay.querySelector(`[data-bundle-texture="${key}"]`).files[0] || null;
      state.clearTexture = Boolean(overlay.querySelector(`[data-bundle-clear-texture="${key}"]`)?.checked);
      state.scale = Math.max(0.1, Math.min(4, Number(overlay.querySelector(`[data-bundle-scale="${key}"]`).value) || 1));
      state.position = ["x", "y", "z"].map((axis) => Math.max(-4, Math.min(4, Number(overlay.querySelector(`[data-bundle-position="${key}-${axis}"]`).value) || 0)));
      state.rotation = ["x", "y", "z"].map((axis) => Math.max(-180, Math.min(180, Number(overlay.querySelector(`[data-bundle-rotation="${key}-${axis}"]`).value) || 0)));
      const token = ++state.token;
      removePartGroup(state);
      for (let i = hiddenMaterials.length - 1; i >= 0; i--) {
        const [material, hiddenKey] = hiddenMaterials[i];
        if (hiddenKey !== key) continue;
        material.visible = material.userData.bundlePreviewOriginalVisible !== false;
        hiddenMaterials.splice(i, 1);
      }
      for (const mesh of hiddenMeshes) {
        if (mesh.userData.bundlePreviewPart === key) {
          mesh.visible = mesh.userData.bundlePreviewOriginalVisible !== false;
          delete mesh.userData.bundlePreviewPart;
        }
      }
      if (!state.file && !state.existing?.mesh_url) { dirty(); return; }
      try {
        const source = state.file ? await readText(state.file) : await fetch(state.existing.mesh_url).then((response) => {
          if (!response.ok) throw new Error("Could not load existing mesh");
          return response.text();
        });
        if (disposed || token !== state.token) return;
        const object = new OBJLoaderClass().parse(source);
        const bounds = new THREE.Box3().setFromObject(object);
        const center = bounds.getCenter(new THREE.Vector3());
        object.position.sub(center);
        let texture = null;
        if (state.textureFile || (state.existing?.texture_url && !state.clearTexture)) {
          const source = state.textureFile ? await readDataUrl(state.textureFile) : state.existing.texture_url;
          if (disposed || token !== state.token) return;
          texture = await new Promise((resolve, reject) => new THREE.TextureLoader().load(source, resolve, undefined, reject));
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.flipY = true;
        }
        const material = new THREE.MeshPhongMaterial({ map: texture, color: 0xffffff, side: THREE.DoubleSide, specular: 0x191919, shininess: 8 });
        object.traverse((node) => {
          if (!node.isMesh) return;
          node.geometry.computeVertexNormals();
          smoothExistingVertexNormals(node.geometry);
          node.material = material;
          node.castShadow = true;
          node.frustumCulled = false;
        });
        const bone = findBone(key);
        const group = new THREE.Group();
        group.scale.setScalar(state.scale);
        state.anchor = readPartCenter(key, bone);
        group.position.copy(state.anchor).add(new THREE.Vector3(...state.position));
        group.rotation.set(...state.rotation.map((degrees) => THREE.MathUtils.degToRad(degrees)), "XYZ");
        group.add(object);
        (bone || avatar).add(group);
        state.group = group;
        avatar.traverse((node) => {
          if (!node.isMesh) return;
          let parent = node;
          while (parent && parent !== avatar) {
            if (parent === group) return;
            parent = parent.parent;
          }
          splitAvatarBodyMesh(node);
          const materials = Array.isArray(node.material) ? node.material : [node.material];
          let matchedMaterial = false;
          for (const candidate of materials) {
            if (candidate.userData?.bundlePreviewBodyPart !== key) continue;
            candidate.userData.bundlePreviewPart = key;
            candidate.visible = false;
            hiddenMaterials.push([candidate, key]);
            matchedMaterial = true;
          }
          if (matchedMaterial) return;
          const name = normalizedName(node.name);
          if (!(tokens[key] || []).some((partToken) => name.includes(partToken))) return;
          if (node.userData.bundlePreviewPart && node.userData.bundlePreviewPart !== key) return;
          node.userData.bundlePreviewOriginalVisible = node.visible;
          node.userData.bundlePreviewPart = key;
          node.visible = false;
          if (!hiddenMeshes.includes(node)) hiddenMeshes.push(node);
        });
        dirty();
      } catch (error) {
        console.warn(`Could not preview ${key} bundle mesh`, error);
      }
    };
    const updateScale = (key) => {
      const state = partState.get(key);
      if (!state) return;
      state.scale = Math.max(0.1, Math.min(4, Number(overlay.querySelector(`[data-bundle-scale="${key}"]`).value) || 1));
      state.group?.scale.setScalar(state.scale);
      dirty();
    };
    const updateTransform = (key) => {
      const state = partState.get(key);
      if (!state) return;
      state.position = ["x", "y", "z"].map((axis) => Math.max(-4, Math.min(4, Number(overlay.querySelector(`[data-bundle-position="${key}-${axis}"]`).value) || 0)));
      state.rotation = ["x", "y", "z"].map((axis) => Math.max(-180, Math.min(180, Number(overlay.querySelector(`[data-bundle-rotation="${key}-${axis}"]`).value) || 0)));
      if (state.group && state.anchor) {
        state.group.position.copy(state.anchor).add(new THREE.Vector3(...state.position));
        state.group.rotation.set(...state.rotation.map((degrees) => THREE.MathUtils.degToRad(degrees)), "XYZ");
      }
      dirty();
    };
    const init = async () => {
      try {
        const three = await import("https://unpkg.com/three@0.160.0/build/three.module.js");
        const [{ OBJLoader }, { GLTFLoader }] = await Promise.all([
          import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/OBJLoader.js"),
          import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js"),
        ]);
        if (disposed) return;
        THREE = three; OBJLoaderClass = OBJLoader; GLTFLoaderClass = GLTFLoader;
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.NoToneMapping;
        renderer.setClearColor(0xffffff, 0);
        scene = new THREE.Scene(); scene.background = new THREE.Color(0xf2f0ec);
        const ambientIntensity = (Math.PI / 2) * 0.7;
        scene.add(new THREE.AmbientLight(new THREE.Color(128 / 255, 128 / 255, 128 / 255), ambientIntensity));
        const thumbDir = new THREE.Vector3(-0.47489210963249207, 0.8225368857383728, 0.3129066228866577);
        const thumbLightColor = new THREE.Color(Math.PI, Math.PI, Math.PI);
        const key = new THREE.DirectionalLight(thumbLightColor, 0.82);
        key.position.copy(thumbDir).multiplyScalar(10); scene.add(key);
        const fill = new THREE.DirectionalLight(thumbLightColor, Math.PI * 0.045);
        fill.position.copy(thumbDir).multiplyScalar(-10); scene.add(fill);
        camera = new THREE.PerspectiveCamera(70, 1, 0.001, 5000);
        camera.rotation.order = "YXZ";
        const gltf = await new Promise((resolve, reject) => new GLTFLoaderClass().load("uploads/r6_roblox_noob_animated.glb", resolve, undefined, reject));
        if (disposed) { renderer.dispose(); return; }
        avatar = gltf.scene;
        avatar.traverse((node) => { if (node.isMesh) { splitAvatarBodyMesh(node); node.castShadow = true; node.frustumCulled = false; } });
        scene.add(avatar);
        avatar.updateMatrixWorld(true);
        const avatarBounds = new THREE.Box3().setFromObject(avatar);
        const avatarSphere = avatarBounds.getBoundingSphere(new THREE.Sphere());
        fitDistance = Math.max(0.1, avatarSphere.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 1.16);
        distance = fitDistance * 1.25;
        resizeObserver = new ResizeObserver(dirty); resizeObserver.observe(canvas);
        canvas.addEventListener("pointerdown", (event) => {
          pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
          canvas.setPointerCapture(event.pointerId);
          if (pointers.size === 1) drag = [event.clientX, event.clientY];
          else { drag = null; pinchDistance = pointerGap(); }
        });
        canvas.addEventListener("pointermove", (event) => {
          if (!pointers.has(event.pointerId)) return;
          const previous = pointers.get(event.pointerId);
          pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
          if (pointers.size >= 2) {
            const gap = pointerGap();
            if (pinchDistance) setZoom(distance * (pinchDistance / gap));
            pinchDistance = gap;
            dirty();
            return;
          }
          if (!drag) return;
          yaw -= (event.clientX - drag[0]) * 0.009;
          pitch = Math.max(-0.25, Math.min(0.8, pitch + (event.clientY - drag[1]) * 0.006));
          drag = [event.clientX, event.clientY]; dirty();
        });
        const endPointer = (event) => {
          pointers.delete(event.pointerId);
          pinchDistance = 0;
          if (pointers.size === 1) {
            const remaining = pointers.values().next().value;
            drag = [remaining.x, remaining.y];
          } else drag = null;
        };
        canvas.addEventListener("pointerup", endPointer);
        canvas.addEventListener("pointercancel", endPointer);
        canvas.addEventListener("wheel", (event) => { event.preventDefault(); setZoom(distance + Math.sign(event.deltaY) * fitDistance * 0.08); dirty(); }, { passive: false });
        overlay.querySelector("[data-bundle-zoom-out]").addEventListener("click", () => { setZoom(distance * 1.18); dirty(); });
        overlay.querySelector("[data-bundle-zoom-in]").addEventListener("click", () => { setZoom(distance / 1.18); dirty(); });
        dirty();
        for (const [key] of parts) if (overlay.querySelector(`[data-bundle-mesh="${key}"]`).files[0] || partState.get(key)?.existing?.mesh_url) void update(key);
      } catch (error) { console.warn("R6 bundle preview could not initialize", error); }
    };
    let pinchDistance = 0;
    const pointerGap = () => {
      const [a, b] = [...pointers.values()];
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    };
    const setZoom = (value) => { distance = Math.max(fitDistance * 0.55, Math.min(fitDistance * 2.6, value)); };
    const ready = init();
    const bakeThumbnail = async () => {
      await ready;
      if (!renderer || !avatar || disposed) throw new Error("Bundle preview is not ready yet.");
      await Promise.all(parts.map(([key]) => {
        const state = partState.get(key);
        return state?.file || state?.existing?.mesh_url ? update(key) : Promise.resolve();
      }));
      const oldPixelRatio = renderer.getPixelRatio();
      const oldDistance = distance, oldPitch = pitch;
      const oldBackground = scene.background;
      const oldClearColor = renderer.getClearColor(new THREE.Color()).clone();
      const oldClearAlpha = renderer.getClearAlpha();
      const oldCameraPosition = camera.position.clone();
      const oldCameraRotation = camera.rotation.clone();
      const oldCameraRotationOrder = camera.rotation.order;
      const oldCameraFov = camera.fov;
      try {
        scene.background = null;
        renderer.setClearColor(0xffffff, 0);
        renderer.setPixelRatio(1);
        renderer.setSize(512, 512, false);
        camera.aspect = 1;
        camera.fov = 70;
        camera.rotation.order = "YXZ";
        camera.rotation.set(
          THREE.MathUtils.degToRad(-23.927),
          THREE.MathUtils.degToRad(26.341),
          0,
        );
        camera.updateProjectionMatrix();
        avatar.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(avatar);
        const sphere = bounds.getBoundingSphere(new THREE.Sphere());
        const distanceToFit = sphere.radius / Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * 1.12;
        camera.updateMatrixWorld(true);
        const direction = new THREE.Vector3();
        camera.getWorldDirection(direction);
        camera.position.copy(sphere.center).addScaledVector(direction, -distanceToFit);
        camera.updateMatrixWorld(true);
        renderer.render(scene, camera);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("Could not render the bundle thumbnail.");
        return new File([blob], "bundle-thumbnail.png", { type: "image/png" });
      } finally {
        distance = oldDistance;
        pitch = oldPitch;
        scene.background = oldBackground;
        renderer.setClearColor(oldClearColor, oldClearAlpha);
        camera.position.copy(oldCameraPosition);
        camera.rotation.order = oldCameraRotationOrder;
        camera.rotation.copy(oldCameraRotation);
        camera.fov = oldCameraFov;
        renderer.setPixelRatio(oldPixelRatio);
        renderer.setSize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), false);
        camera.aspect = Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
        camera.updateProjectionMatrix();
        dirty();
      }
    };
    return {
      ready,
      update,
      updateScale,
      updateTransform,
      bakeThumbnail,
      dispose() {
        disposed = true;
        if (raf) cancelAnimationFrame(raf);
        resizeObserver?.disconnect();
        for (const state of partState.values()) removePartGroup(state);
        if (renderer) { renderer.renderLists?.dispose?.(); renderer.dispose(); }
      },
    };
  }

  function openBundleForm(existingItem = null) {
    if (!isAdminUser && !isOwnerUser && !existingItem?.can_edit) return;
    if (existingItem && !isAdminUser && !existingItem.can_edit) return;
    const escBundle = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const parts = [
      ["rightArm", "Right arm"], ["leftArm", "Left arm"], ["head", "Head"],
      ["torso", "Torso"], ["rightLeg", "Right leg"], ["leftLeg", "Left leg"],
    ];
    showOverlay(`<div class="shop-card up-card"><h3>${existingItem ? "Edit R6 bundle" : "Publish R6 bundle"}</h3>
      <div class="bundle-preview-wrap"><canvas id="bundle-preview-canvas" aria-label="R6 bundle preview"></canvas></div>
      <div class="bundle-preview-zoom" role="group" aria-label="Preview camera zoom"><span>Zoom</span><button type="button" data-bundle-zoom-out aria-label="Zoom out" title="Zoom out">−</button><button type="button" data-bundle-zoom-in aria-label="Zoom in" title="Zoom in">+</button></div>
      <div class="bundle-thumb-preview">
        <img id="bundle-thumb-preview-image" alt="Generated bundle thumbnail" hidden>
        <div><button class="shop-btn shop-btn-ghost" type="button" data-bundle-thumb-preview>Preview thumbnail</button><p class="shop-msg" data-bundle-thumb-status></p></div>
      </div>
      <div class="shop-field"><label>Name</label><input id="bundle-name" maxlength="60" placeholder="My bundle" value="${escBundle(existingItem?.name)}"></div>
      <div class="shop-field"><label>Price (webbux)</label><input id="bundle-price" type="number" min="0" step="1" value="${Number(existingItem?.price) || 0}"></div>
      <div class="shop-field bundle-editor-select"><label for="bundle-part-select">Body part</label><select id="bundle-part-select">
        ${parts.map(([key, label]) => `<option value="${key}">${label}</option>`).join("")}
      </select></div>
      ${parts.map(([key, label], partIndex) => `<fieldset class="shop-field bundle-part-editor" data-bundle-editor="${key}"${partIndex ? " hidden" : ""}>
        <legend>${label}</legend>
        <label>Mesh (.obj)</label><input type="file" accept=".obj,text/plain,application/octet-stream" data-bundle-mesh="${key}">
        ${existingItem?.bundle_data?.[key]?.mesh_url ? `<small>Mesh saved. Choose another file to replace it.</small>` : ""}
        <label>Texture (optional)</label><input type="file" accept="image/*" data-bundle-texture="${key}">
        ${existingItem?.bundle_data?.[key]?.texture_url ? `<label><input type="checkbox" data-bundle-clear-texture="${key}"> Remove saved texture</label>` : ""}
        <label>Scale</label><input type="number" min="0.1" max="4" step="0.05" value="${Number(existingItem?.bundle_data?.[key]?.scale) || 1}" data-bundle-scale="${key}">
        <label>Position</label><div class="bundle-slider-grid">
          ${["x", "y", "z"].map((axis, axisIndex) => { const value = Number(existingItem?.bundle_data?.[key]?.position?.[axisIndex]) || 0; return `<label><span>${axis.toUpperCase()}</span><input aria-label="${label} position ${axis.toUpperCase()}" type="range" min="-4" max="4" step="0.05" value="${value}" data-bundle-position="${key}-${axis}"><output data-bundle-value="${key}-position-${axis}">${value.toFixed(2)}</output></label>`; }).join("")}
        </div>
        <label style="margin-top:10px">Rotation</label><div class="bundle-slider-grid">
          ${["x", "y", "z"].map((axis, axisIndex) => { const value = Number(existingItem?.bundle_data?.[key]?.rotation?.[axisIndex]) || 0; return `<label><span>${axis.toUpperCase()}</span><input aria-label="${label} rotation ${axis.toUpperCase()}" type="range" min="-180" max="180" step="1" value="${value}" data-bundle-rotation="${key}-${axis}"><output data-bundle-value="${key}-rotation-${axis}">${value}°</output></label>`; }).join("")}
        </div>
      </fieldset>`).join("")}
      <p class="shop-msg" data-bundle-save-status></p><div class="shop-row"><button class="shop-btn shop-btn-ghost" data-close>Cancel</button><button class="shop-btn shop-btn-primary" data-bundle-publish>${existingItem ? "Save changes" : "Publish"}</button></div>
      </div>`);
    const msg = overlay.querySelector("[data-bundle-save-status]");
    const button = overlay.querySelector("[data-bundle-publish]");
    const thumbPreviewButton = overlay.querySelector("[data-bundle-thumb-preview]");
    const thumbPreviewImage = overlay.querySelector("#bundle-thumb-preview-image");
    const thumbPreviewStatus = overlay.querySelector("[data-bundle-thumb-status]");
    const preview = makeBundlePreview(overlay, parts, existingItem?.bundle_data || {});
    disposeOpenBundlePreview = preview.dispose;
    let thumbPreviewUrl = null;
    const showBundleThumbnailPreview = async () => {
      thumbPreviewButton.disabled = true;
      thumbPreviewStatus.textContent = "Rendering thumbnail…";
      thumbPreviewStatus.className = "shop-msg";
      try {
        const thumbnail = await preview.bakeThumbnail();
        if (thumbPreviewUrl) URL.revokeObjectURL(thumbPreviewUrl);
        thumbPreviewUrl = URL.createObjectURL(thumbnail);
        thumbPreviewImage.src = thumbPreviewUrl;
        thumbPreviewImage.hidden = false;
        thumbPreviewStatus.textContent = "This is the thumbnail saved when you publish.";
        thumbPreviewStatus.className = "shop-msg ok";
      } catch (error) {
        thumbPreviewStatus.textContent = error.message || "Could not render thumbnail.";
        thumbPreviewStatus.className = "shop-msg err";
      } finally {
        thumbPreviewButton.disabled = false;
      }
    };
    const disposePreview = preview.dispose;
    preview.dispose = () => {
      if (thumbPreviewUrl) URL.revokeObjectURL(thumbPreviewUrl);
      disposePreview();
    };
    disposeOpenBundlePreview = preview.dispose;
    thumbPreviewButton.addEventListener("click", () => void showBundleThumbnailPreview());
    thumbPreviewStatus.textContent = existingItem ? "Loading current bundle…" : "Add bundle parts, then preview.";
    if (existingItem) void preview.ready.then(() => showBundleThumbnailPreview());
    const markBundleThumbnailStale = () => {
      thumbPreviewButton.textContent = "Refresh thumbnail";
      if (thumbPreviewImage.hidden) thumbPreviewStatus.textContent = "Changes made. Preview when ready.";
      else {
        thumbPreviewStatus.textContent = "Bundle changed. Refresh to see the new thumbnail.";
        thumbPreviewStatus.className = "shop-msg";
      }
    };
    const partSelect = overlay.querySelector("#bundle-part-select");
    partSelect.addEventListener("change", () => {
      overlay.querySelectorAll("[data-bundle-editor]").forEach((editor) => { editor.hidden = editor.dataset.bundleEditor !== partSelect.value; });
    });
    for (const [key] of parts) {
      overlay.querySelector(`[data-bundle-mesh="${key}"]`).addEventListener("change", () => { markBundleThumbnailStale(); void preview.update(key); });
      overlay.querySelector(`[data-bundle-texture="${key}"]`).addEventListener("change", () => { markBundleThumbnailStale(); void preview.update(key); });
      overlay.querySelector(`[data-bundle-clear-texture="${key}"]`)?.addEventListener("change", () => { markBundleThumbnailStale(); void preview.update(key); });
      overlay.querySelector(`[data-bundle-scale="${key}"]`).addEventListener("input", () => { markBundleThumbnailStale(); preview.updateScale(key); });
      overlay.querySelectorAll(`[data-bundle-position^="${key}-"], [data-bundle-rotation^="${key}-"]`).forEach((input) => input.addEventListener("input", () => {
        markBundleThumbnailStale();
        const axis = input.dataset.bundlePosition?.split("-").pop() || input.dataset.bundleRotation.split("-").pop();
        const type = input.dataset.bundlePosition ? "position" : "rotation";
        const output = overlay.querySelector(`[data-bundle-value="${key}-${type}-${axis}"]`);
        output.textContent = type === "rotation" ? `${input.value}°` : Number(input.value).toFixed(2);
        preview.updateTransform(key);
      }));
    }
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    button.addEventListener("click", async () => {
      const name = overlay.querySelector("#bundle-name").value.trim();
      const selected = parts.filter(([key]) => overlay.querySelector(`[data-bundle-mesh="${key}"]`).files[0] || existingItem?.bundle_data?.[key]?.mesh_url);
      if (!name) { msg.textContent = "Enter a name."; msg.className = "shop-msg err"; return; }
      if (!selected.length) { msg.textContent = "Choose at least one part mesh."; msg.className = "shop-msg err"; return; }
      button.disabled = true;
      msg.textContent = existingItem ? "Saving bundle…" : "Uploading bundle…";
      msg.className = "shop-msg";
      try {
        msg.textContent = "Rendering bundle thumbnail…";
        const thumbnail = await preview.bakeThumbnail();
        const thumbnail_url = await uploadFile("/api/hardcore-hat-upload", "texture", thumbnail);
        const bundle_data = {};
        for (const [key] of selected) {
          const meshFile = overlay.querySelector(`[data-bundle-mesh="${key}"]`).files[0];
          const textureFile = overlay.querySelector(`[data-bundle-texture="${key}"]`).files[0];
          const clearTexture = Boolean(overlay.querySelector(`[data-bundle-clear-texture="${key}"]`)?.checked);
          bundle_data[key] = {
            mesh_url: meshFile ? await uploadFile("/api/hardcore-hat-upload", "model", meshFile) : existingItem.bundle_data[key].mesh_url,
            texture_url: textureFile ? await uploadFile("/api/hardcore-hat-upload", "texture", textureFile) : (clearTexture ? null : existingItem?.bundle_data?.[key]?.texture_url || null),
            scale: Math.max(0.1, Math.min(4, Number(overlay.querySelector(`[data-bundle-scale="${key}"]`).value) || 1)),
            position: ["x", "y", "z"].map((axis) => Math.max(-4, Math.min(4, Number(overlay.querySelector(`[data-bundle-position="${key}-${axis}"]`).value) || 0))),
            rotation: ["x", "y", "z"].map((axis) => Math.max(-180, Math.min(180, Number(overlay.querySelector(`[data-bundle-rotation="${key}-${axis}"]`).value) || 0))),
          };
        }
        const payload = {
          ...(existingItem ? { item_id: existingItem.item_id } : {}),
          name, category: "bundle", price: Math.max(0, Math.floor(Number(overlay.querySelector("#bundle-price").value) || 0)),
          mesh_url: Object.values(bundle_data)[0].mesh_url,
          texture_url: Object.values(bundle_data).find((part) => part.texture_url)?.texture_url || null,
          thumbnail_url,
          bundle_data,
        };
        await api(existingItem ? "/api/catalog/edit" : "/api/catalog/add", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
        hideOverlay();
        await loadCatalog();
        document.getElementById("game-frame")?.contentWindow?.postMessage({ type: "webblox:catalog-updated" }, "*");
        toast(existingItem ? `"${name}" updated!` : `"${name}" added to the shop!`);
      } catch (err) {
        msg.textContent = err.message;
        msg.className = "shop-msg err";
        button.disabled = false;
      }
    });
  }

  // Clothing upload: an image, a name, a price and a type (shirt, pants, or
  // face). The image is stored and used as the item thumbnail; the item is
  // registered with that category. Face items render on the avatar's head.
  function openClothingForm(presetType) {
    if (!isAdminUser && !isOwnerUser) return;
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const faceSelected = presetType === "face";
    const pantsSelected = presetType === "pants";
    showOverlay(`
      <div class="shop-card">
        <h3>Upload ${faceSelected ? "face" : pantsSelected ? "pants" : "shirt"}</h3>
        <div class="shop-field"><label>Item image</label><input id="cl-img" type="file" accept="image/*"></div>
        <div class="shop-field">
          <label>Type</label>
          <select id="cl-type">
            <option value="shirt"${!faceSelected && !pantsSelected ? " selected" : ""}>Shirt</option>
            <option value="pants"${pantsSelected ? " selected" : ""}>Pants</option>
            <option value="face"${faceSelected ? " selected" : ""}>Face</option>
          </select>
        </div>
        <div class="shop-field"><label>Name</label><input id="cl-name" maxlength="60" placeholder="My Cool Shirt"></div>
        <div class="shop-field"><label>Price (webbux)</label><input id="cl-price" type="number" min="0" step="1" value="0" inputmode="numeric"></div>
        <p class="shop-msg"></p>
        <div class="shop-row">
          <button class="shop-btn shop-btn-ghost" data-close>Cancel</button>
          <button class="shop-btn shop-btn-primary" data-cl-up>Upload</button>
        </div>
      </div>`);
    const msg = overlay.querySelector(".shop-msg");
    const upBtn = overlay.querySelector("[data-cl-up]");
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    upBtn.addEventListener("click", async () => {
      const name = overlay.querySelector("#cl-name").value.trim();
      const img = overlay.querySelector("#cl-img").files[0];
      if (!name) { msg.textContent = "Enter a name."; msg.className = "shop-msg err"; return; }
      if (!img) { msg.textContent = "Choose an image."; msg.className = "shop-msg err"; return; }
      upBtn.disabled = true;
      msg.textContent = "Uploading…";
      msg.className = "shop-msg";
      try {
        const imgUrl = await uploadFile("/api/hardcore-hat-upload", "texture", img);
        const price = Math.max(0, Math.floor(Number(overlay.querySelector("#cl-price").value) || 0));
        await api("/api/catalog/add", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
          name, category: overlay.querySelector("#cl-type").value,
          mesh_url: imgUrl, texture_url: imgUrl, thumbnail_url: imgUrl,
          price,
        }) });
        hideOverlay();
        await loadCatalog();
        toast(`"${name}" added to the shop!`);
      } catch (err) {
        msg.textContent = err.message;
        msg.className = "shop-msg err";
        upBtn.disabled = false;
      }
    });
  }
  function openEdit(item) { openHatForm(item); }

  // Owner-only editing of the built-in game items (Messy Hair, Fedora, ...).
  // The hardcore owner may only change the name, price, and creator — the mesh,
  // scale, rotation, and attachments are fixed for the in-game items.
  function openDefaultEdit(item) {
    if (!isOwnerOnly) return;
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    showOverlay(`
      <div class="shop-card">
        <h3>Edit built-in item</h3>
        <div class="shop-field"><label>Name</label><input id="de-name" maxlength="60" value="${esc(item.name)}"></div>
        <div class="shop-field"><label>Price (webbux)</label><input id="de-price" type="number" min="0" step="1" value="${Number(item.price) || 0}"></div>
        <div class="shop-field"><label>Creator</label><input id="de-creator" maxlength="60" value="${esc(item.owner_name || "Webblox")}"></div>
        <p class="shop-msg"></p>
        <div class="shop-row">
          <button class="shop-btn shop-btn-ghost" data-close>Cancel</button>
          <button class="shop-btn shop-btn-primary" data-de-save>Save</button>
        </div>
      </div>`);
    const msg = overlay.querySelector(".shop-msg");
    const saveBtn = overlay.querySelector("[data-de-save]");
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    saveBtn.addEventListener("click", async () => {
      const name = overlay.querySelector("#de-name").value.trim();
      if (!name) { msg.textContent = "Enter a name."; msg.className = "shop-msg err"; return; }
      saveBtn.disabled = true;
      msg.textContent = "Saving…";
      msg.className = "shop-msg";
      try {
        await api("/api/catalog/edit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
          item_id: item.item_id,
          name,
          price: Math.max(0, Math.floor(Number(overlay.querySelector("#de-price").value) || 0)),
          owner_name: overlay.querySelector("#de-creator").value.trim() || "Webblox",
        }) });
        hideOverlay();
        await loadCatalog();
        toast(`"${name}" updated!`);
      } catch (err) {
        msg.textContent = err.message;
        msg.className = "shop-msg err";
        saveBtn.disabled = false;
      }
    });
  }

  async function uploadFile(path, kind, file) {
    const type = file.type || (kind === "model" ? "application/octet-stream" : kind === "mtl" ? "text/plain" : "application/octet-stream");
    const res = await api(path, { method: "POST", headers: { "content-type": type, "x-upload-kind": kind }, body: file });
    return res.url;
  }

  function makeUploadPreview(overlay) {
    const canvas = overlay.querySelector("#up-preview");
    const modelFile = overlay.querySelector("#up-model");
    const texFile = overlay.querySelector("#up-tex");
    const state = { pos: [0, 1.35, 0], rot: [0, 0, 0], scale: 1, thumb: 0, attach: "Head", yaw: 0, pitch: -23.9, dist: 12, modelUrl: null, texUrl: null };
    const controls = {
      x: overlay.querySelector("#up-x"),
      y: overlay.querySelector("#up-y"),
      z: overlay.querySelector("#up-z"),
      rX: overlay.querySelector("#up-rx"),
      rY: overlay.querySelector("#up-ry"),
      rZ: overlay.querySelector("#up-rz"),
      scale: overlay.querySelector("#up-scale"),
      thumb: overlay.querySelector("#up-thumb"),
    };
    const readouts = {
      x: overlay.querySelector("#up-x-value"),
      y: overlay.querySelector("#up-y-value"),
      z: overlay.querySelector("#up-z-value"),
      rX: overlay.querySelector("#up-rx-value"),
      rY: overlay.querySelector("#up-ry-value"),
      rZ: overlay.querySelector("#up-rz-value"),
      scale: overlay.querySelector("#up-scale-value"),
      thumb: overlay.querySelector("#up-thumb-value"),
    };
    let THREE = null;
    let OBJLoaderCls = null, GLTFLoaderCls = null;
    let renderer = null, scene = null, camera = null, avatarGroup = null, accGroup = null, thumbGroup = null, scaleGroup = null;
    let thumbRenderer = null, thumbCamera = null, thumbScene = null, thumbRoot = null;
    let avatarModel = null;
    let modelObj = null, accMesh = null, modelTex = null;
    // Normalization factor applied while loading the OBJ: the game loads the
    // same raw OBJ and applies the SAVED scale to the (recentered) geometry,
    // so this factor is folded into the saved scale so preview == in-game size.
    state.norm = 1;
    let rafId = 0;
    const dirty = () => { if (rafId) return; rafId = requestAnimationFrame(renderLoop); };

    async function ensureTHREE() {
      if (THREE) return;
      const a = await import("https://unpkg.com/three@0.160.0/build/three.module.js");
      const [{ OBJLoader }, { GLTFLoader }] = await Promise.all([
        import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/OBJLoader.js"),
        import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js"),
      ]);
      // THREE and these loader modules are read-only ES module namespaces, so
      // hang the loaders off plain locals rather than the namespace object.
      THREE = a; OBJLoaderCls = OBJLoader; GLTFLoaderCls = GLTFLoader;
    }

    async function init() {
      await ensureTHREE();
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      renderer.setPixelRatio(1);
      renderer.setSize(320, 320, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf2f0ec);
      scene.add(new THREE.AmbientLight(new THREE.Color(128 / 255, 128 / 255, 128 / 255), Math.PI / 2));
      const dir = new THREE.Vector3(-0.47489210963249207, 0.8225368857383728, 0.3129066228866577);
      const key = new THREE.DirectionalLight(new THREE.Color(Math.PI, Math.PI, Math.PI), 1.0);
      key.position.copy(dir).multiplyScalar(10); scene.add(key);
      const fill = new THREE.DirectionalLight(new THREE.Color(Math.PI, Math.PI, Math.PI), Math.PI * 0.1);
      fill.position.copy(dir).multiplyScalar(-10); scene.add(fill);
      camera = new THREE.PerspectiveCamera(55, 1, 0.01, 100);
      camera.rotation.order = "YXZ";
      const thumbCanvas = overlay.querySelector("#up-thumb-canvas");
      if (thumbCanvas) {
        thumbRenderer = new THREE.WebGLRenderer({ canvas: thumbCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
        thumbRenderer.setPixelRatio(1);
        thumbRenderer.setSize(200, 200, false);
        thumbRenderer.outputColorSpace = THREE.SRGBColorSpace;
        thumbRenderer.setClearColor(0xffffff, 1);
        thumbCamera = new THREE.PerspectiveCamera(70, 1, 0.001, 5000);
        thumbCamera.rotation.order = "YXZ";
        // The thumbnail is rendered in its OWN scene holding only a clone of the
        // hat. This keeps the "Icon" spin strictly on the shop card — it can
        // never leak into (or get hidden by) the avatar preview, which fixes the
        // empty-thumbnail + thumbnail spin bleeding into the avatar.
        thumbScene = new THREE.Scene();
        thumbScene.background = new THREE.Color(0xffffff);
        thumbScene.add(new THREE.AmbientLight(new THREE.Color(128 / 255, 128 / 255, 128 / 255), Math.PI / 2));
        const td = new THREE.Vector3(-0.47489210963249207, 0.8225368857383728, 0.3129066228866577);
        const tk = new THREE.DirectionalLight(new THREE.Color(Math.PI, Math.PI, Math.PI), 1.0);
        tk.position.copy(td).multiplyScalar(10); thumbScene.add(tk);
        const tf = new THREE.DirectionalLight(new THREE.Color(Math.PI, Math.PI, Math.PI), Math.PI * 0.15);
        tf.position.copy(td).multiplyScalar(-10); thumbScene.add(tf);
        thumbRoot = new THREE.Group();
        thumbScene.add(thumbRoot);
      }
      await buildAvatar();
      renderLoop();
      renderThumb();
    }

    function buildAvatar() {
      avatarGroup = new THREE.Group();
      scene.add(avatarGroup);
      accGroup = new THREE.Group();
      // The accessory (game) offset lives on accGroup; a nested thumbGroup holds
      // the hat and carries the THUMBNAIL-ONLY rotation ("Icon" slider), so the
      // preview/thumbnail can spin the hat without changing its in-game rotation.
      thumbGroup = new THREE.Group();
      accGroup.add(thumbGroup);
      // The user's Scale slider drives this nested group. Because it wraps the
      // (already recentered) mesh, scaling it grows/shrinks the hat about its
      // own center instead of dragging the pivot off-center (which used to
      // fling the hat into "limbo" or move it diagonally).
      scaleGroup = new THREE.Group();
      thumbGroup.add(scaleGroup);
      // Mount the accessory the same way the game does: as a child of the
      // avatar's attach bone, at the saved offset. Rotation order matches the
      // in-game apply path so X/Y/Z rotations render identically here.
      accGroup.rotation.order = "XYZ";
      accGroup.position.set(...state.pos);
      accGroup.rotation.set(
        THREE.MathUtils.degToRad(state.rot[0]),
        THREE.MathUtils.degToRad(state.rot[1]),
        THREE.MathUtils.degToRad(state.rot[2])
      );
      try {
        new Promise((res, rej) =>
          new GLTFLoaderCls().load("uploads/r6_roblox_noob_animated.glb", res, undefined, rej)
        ).then((gltf) => {
          const model = gltf.scene;
          model.traverse((o) => { o.castShadow = true; });
          avatarGroup.add(model);
          avatarModel = model;
          mountAccessory(state.attach);
          dirty();
        }).catch((e) => {
          console.warn("game avatar load failed, using fallback", e);
          buildFallbackAvatar();
          avatarGroup.add(accGroup);
          dirty();
        });
      } catch (e) {
        buildFallbackAvatar();
        avatarGroup.add(accGroup);
      }
    }

    function findAttachBone(attach) {
      if (!avatarModel) return null;
      const tokens = {
        Head: ["head", "neck"],
        Torso: ["torso", "chest", "spine", "upperbody", "root"],
        LeftArm: ["leftupperarm", "leftforearm", "larm", "leftarm"],
        RightArm: ["rightupperarm", "rightforearm", "rarm", "rightarm"],
        LeftLeg: ["lefthip", "leftthigh", "lleg", "leftupperleg", "leftlowerleg", "leftleg", "leftfoot", "leftcalf"],
        RightLeg: ["righthip", "rightthigh", "rleg", "rightupperleg", "rightlowerleg", "rightleg", "rightfoot", "rightcalf"],
      }[attach] || ["head", "neck"];
      let found = null;
      avatarModel.traverse((o) => {
        if (found || !o.isBone) return;
        const name = String(o.name || "").replace(/[^a-z0-9]/gi, "").toLowerCase();
        if (tokens.some((t) => name.includes(t)) && !name.includes("end")) found = o;
      });
      return found;
    }

    function mountAccessory(attach) {
      if (!accGroup) return;
      accGroup.parent?.remove(accGroup);
      const bone = findAttachBone(attach);
      if (bone) bone.add(accGroup);
      else {
        avatarGroup.add(accGroup);
        // No attach bone found (e.g. the fallback box avatar): make sure a hat
        // whose Y offset is ~0 isn't left at the avatar's feet where it would
        // be invisible — lift it to head height.
        if (!Number(accGroup.position.y)) accGroup.position.y = 1.3;
      }
      dirty();
    }

    // Box stand-in used only if the real avatar model ever fails to load.
    function buildFallbackAvatar() {
      const skin = new THREE.MeshPhongMaterial({ color: 0xf3c066, side: THREE.DoubleSide });
      const legCloth = new THREE.MeshPhongMaterial({ color: 0x4a74d4, side: THREE.DoubleSide });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.34), skin);
      torso.position.y = 1.05; torso.castShadow = true; avatarGroup.add(torso);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.72), new THREE.MeshPhongMaterial({ color: 0xf8d38a, side: THREE.DoubleSide }));
      head.position.y = 1.68; head.castShadow = true; avatarGroup.add(head);
      [[-0.41, 0.93], [0.41, 0.93]].forEach(([x, y]) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.2), skin);
        arm.position.set(x, y, 0); arm.castShadow = true; avatarGroup.add(arm);
      });
      [[-0.15, 0.52], [0.15, 0.52]].forEach(([x, y]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.62, 0.28), legCloth);
        leg.position.set(x, y, 0); leg.castShadow = true; avatarGroup.add(leg);
      });
    }

    function buildGroup() { /* placeholder replaced in init() */ }

    function applyObjToModel(obj) {
      if (modelObj) { (scaleGroup || thumbGroup)?.remove(modelObj); modelObj = null; }
      // The camera frames the avatar via its whole bounding sphere, so an
      // oversized or far-offset export would zoom the view out and make both
      // the avatar and hat tiny. Recentre and rescale so the hat sits on the
      // head at a sensible size.
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = new THREE.Vector3(); box.getSize(size);
      const span = Math.max(size.x, size.y, size.z, 0.0001);
      const targetSpan = 1.15; // ~width of the R6 head, in studs
      const s = span > targetSpan ? targetSpan / span : 1;
      state.norm = s;
      // Bake the recenter + normalization into the mesh transform ONCE. It is
      // never rewritten afterward: the Scale slider lives on scaleGroup, and
      // position lives on accGroup. This is what the game reproduces exactly,
      // so the preview and in-game sizes always agree.
      obj.scale.setScalar(s);
      obj.position.set(-center.x * s, -center.y * s, -center.z * s);
      modelObj = obj;
      if (scaleGroup) scaleGroup.scale.setScalar(state.scale || 1);
      if (modelTex) applyTextureToModel(modelTex);
      (scaleGroup || thumbGroup).add(obj);
      // Keep an isolated clone for the shop thumbnail. It carries the Icon
      // yaw only, so the hat on the card can spin without touching the avatar
      // preview or the in-game rotation.
      if (thumbRoot) {
        thumbRoot.clear();
        const clone = obj.clone(true);
        clone.traverse((c) => { if (c.isMesh) { c.frustumCulled = false; } });
        // Recenter the hat inside the thumbnail group so the camera always frames
        // the hat dead-center (its authored pivot/offset never shoves it to one
        // side of the card), then let the Icon spin about that center.
        const box = new THREE.Box3().setFromObject(clone);
        const cen = box.getCenter(new THREE.Vector3());
        clone.position.sub(cen);
        thumbRoot.add(clone);
        thumbRoot.rotation.set(0, THREE.MathUtils.degToRad(state.thumb || 0), 0);
      }
      dirty();
      renderThumb();
    }

    function loadObjFromUrl(url) {
      return new Promise((res, rej) => new OBJLoaderCls().load(url, res, undefined, rej));
    }

    async function loadModel() {
      const file = modelFile.files[0];
      if (!file) { modelObj = null; dirty(); return; }
      try {
        if (!state.modelUrl) {
          state.modelUrl = await new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = () => res(r.result);
            r.onerror = rej;
            r.readAsDataURL(file);
          });
        }
        const obj = await loadObjFromUrl(state.modelUrl);
        applyObjToModel(obj);
      } catch (e) { console.warn("model load failed", e); }
    }

    // Load an already-posted hat (mesh/texture are stable URLs) so the edit form
    // can show the current avatar preview + thumbnail and re-bake the icon. The
    // mesh is fetched as text and parsed (like the upload path) instead of going
    // through OBJLoader's XHR, so remote blob URLs render the same as a local
    // file instead of stalling.
    async function loadExisting(meshUrl, textureUrl) {
      if (!meshUrl) return;
      try {
        state.modelUrl = meshUrl;
        const text = await fetch(meshUrl).then((r) => {
          if (!r.ok) throw new Error("mesh fetch failed");
          return r.text();
        });
        const obj = new OBJLoaderCls().parse(text);
        applyObjToModel(obj);
        if (textureUrl) {
          const tex = await new Promise((res, rej) => new THREE.TextureLoader().load(textureUrl, res, undefined, rej));
          modelTex = tex;
          applyTextureToModel(tex);
          dirty();
        }
        renderThumb();
      } catch (e) { console.warn("existing model load failed", e); }
    }

    function applyTextureToModel(tex) {
      if (!modelObj) return;
      const mat = new THREE.MeshPhongMaterial({ map: tex, side: THREE.DoubleSide });
      mat.color.setRGB(1, 1, 1); mat.specular.setRGB(0.1, 0.1, 0.1); mat.shininess = 8;
      modelObj.traverse((c) => { if (c.isMesh) c.material = mat; });
      if (thumbRoot) {
        thumbRoot.traverse((c) => { if (c.isMesh) c.material = mat; });
      }
    }

    async function loadTexture() {
      const file = texFile.files[0];
      if (!file) { modelTex = null; dirty(); return; }
      try {
        const url = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result);
          r.onerror = rej;
          r.readAsDataURL(file);
        });
        const tex = await new Promise((res, rej) => new THREE.TextureLoader().load(url, res, undefined, rej));
        modelTex = tex;
        applyTextureToModel(tex);
        dirty();
      } catch (e) { console.warn("texture load failed", e); }
    }

    function setPos() {
      state.pos = [
        parseFloat(controls.x.value),
        parseFloat(controls.y.value),
        parseFloat(controls.z.value),
      ];
      state.rot = [
        parseFloat(controls.rX.value) || 0,
        parseFloat(controls.rY.value) || 0,
        parseFloat(controls.rZ.value) || 0,
      ];
      state.scale = parseFloat(controls.scale.value) || 1;
      if (accGroup) {
        accGroup.position.set(...state.pos);
        accGroup.rotation.order = "XYZ";
        accGroup.rotation.set(
          THREE.MathUtils.degToRad(state.rot[0]),
          THREE.MathUtils.degToRad(state.rot[1]),
          THREE.MathUtils.degToRad(state.rot[2])
        );
        if (scaleGroup) scaleGroup.scale.setScalar(state.scale);
      }
      if (readouts.x) readouts.x.textContent = state.pos[0];
      if (readouts.y) readouts.y.textContent = state.pos[1];
      if (readouts.z) readouts.z.textContent = state.pos[2];
      if (readouts.rX) readouts.rX.textContent = `${state.rot[0]}°`;
      if (readouts.rY) readouts.rY.textContent = `${state.rot[1]}°`;
      if (readouts.rZ) readouts.rZ.textContent = `${state.rot[2]}°`;
      if (readouts.scale) readouts.scale.textContent = state.scale.toFixed(2);
      dirty();
      renderThumb();
    }

    function setThumb() {
      state.thumb = parseFloat(controls.thumb.value) || 0;
      if (thumbRoot) thumbRoot.rotation.set(0, THREE.MathUtils.degToRad(state.thumb), 0);
      if (readouts.thumb) readouts.thumb.textContent = `${state.thumb}°`;
      dirty();
      renderThumb();
    }

    // The stored scale already has the OBJ normalization folded in
    // (saved = user_scale * norm). Recompute the raw user scale to put back on
    // the slider so re-editing shows the original value instead of compounding.
    function rebaseScale(savedScale) {
      const norm = state.norm || 1;
      const raw = (Number(savedScale) || norm) / norm;
      controls.scale.value = Math.min(4, Math.max(0.1, raw));
      if (readouts.scale) readouts.scale.textContent = raw.toFixed(2);
      setPos();
    }

    function syncValueReadouts() {
      if (readouts.x) readouts.x.textContent = controls.x.value;
      if (readouts.y) readouts.y.textContent = controls.y.value;
      if (readouts.z) readouts.z.textContent = controls.z.value;
      if (readouts.rX) readouts.rX.textContent = `${controls.rX.value}°`;
      if (readouts.rY) readouts.rY.textContent = `${controls.rY.value}°`;
      if (readouts.rZ) readouts.rZ.textContent = `${controls.rZ.value}°`;
      if (readouts.scale) readouts.scale.textContent = Number(controls.scale.value).toFixed(2);
      if (readouts.thumb) readouts.thumb.textContent = `${controls.thumb.value}°`;
    }

    function setAttach(attach) {
      state.attach = attach;
      mountAccessory(attach);
    }

    function orbit(dx, dy) {
      state.yaw = (state.yaw || 0) + dx * 0.01;
      state.pitch = Math.max(-1.4, Math.min(1.4, (state.pitch || 0) + dy * 0.01));
      dirty();
    }
    function zoom(dz) { state.dist = Math.max(2.5, Math.min(9, state.dist + dz)); dirty(); }

    // Explicit zoom buttons for the avatar preview — work on PC and mobile alike
    // (mobile has no reliable wheel, and browsers may eat a bare pinch that
    // targets the page rather than the canvas).
    const upZoomIn = overlay.querySelector("#up-zoom-in");
    const upZoomOut = overlay.querySelector("#up-zoom-out");
    if (upZoomIn) upZoomIn.addEventListener("click", () => zoom(-0.6));
    if (upZoomOut) upZoomOut.addEventListener("click", () => zoom(0.6));

    function updateCamera() {
      if (!camera || !avatarGroup) return;
      avatarGroup.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(avatarGroup);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      const c = sphere.center;
      const rad = Math.max(sphere.radius, 0.5);
      const r = Math.max(state.dist, rad * 1.6);
      // Orbit the camera around the avatar so yaw/pitch actually apply. The
      // old code set rotation then called lookAt(), which overwrote it and
      // made the preview impossible to rotate.
      const cy = c.y + r * Math.sin(state.pitch);
      const t = r * Math.cos(state.pitch);
      camera.position.set(
        c.x + t * Math.sin(state.yaw),
        cy,
        c.z + t * Math.cos(state.yaw)
      );
      camera.lookAt(c);
    }

    function renderLoop() {
      rafId = 0;
      if (!renderer) return;
      updateCamera();
      renderer.render(scene, camera);
      // Re-render the thumbnail every frame so the Icon rotation (and any live
      // model/target change) always shows on the card, matching the upload flow.
      if (thumbRenderer && thumbScene && thumbRoot) renderThumb();
    }

    // Mirror catalog-thumbs.js fitCamera (the real shop cards) so the upload/
    // edit thumbnail preview matches exactly how the baked card thumbnails look:
    // FOV 70, the fixed -23.927° / 26.341° pitch/yaw, and the camera placed back
    // along its own view axis with NO lookAt (the hat is already centered here).
    const frameThumbCamera = () => {
      if (!thumbCamera || !thumbRoot) return false;
      thumbRoot.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(thumbRoot);
      if (box.isEmpty()) return false;
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      const verticalFov = THREE.MathUtils.degToRad(thumbCamera.fov);
      const distance = (sphere.radius / Math.tan(verticalFov / 2)) * 1.12;
      thumbCamera.rotation.set(
        THREE.MathUtils.degToRad(-23.927),
        THREE.MathUtils.degToRad(26.341),
        0
      );
      thumbCamera.updateMatrixWorld(true);
      const dir = new THREE.Vector3();
      thumbCamera.getWorldDirection(dir);
      thumbCamera.position.set(0, 0, 0).addScaledVector(dir, -Math.max(distance, 0.1));
      thumbCamera.updateMatrixWorld(true);
      return true;
    };

    const renderThumb = () => {
      if (!thumbRenderer || !thumbCamera || !thumbScene) return;
      if (!thumbRoot || thumbRoot.children.length === 0 || !frameThumbCamera()) {
        thumbRenderer.setClearColor(0xffffff, 1);
        thumbRenderer.clear();
        return;
      }
      thumbRenderer.render(thumbScene, thumbCamera);
    };

    canvas.style.cursor = "grab";
    let dragging = false, lastX = 0, lastY = 0;
    const pointers = new Map();
    let pinchDist = 0;
    canvas.style.touchAction = "none";
    canvas.addEventListener("pointerdown", (e) => {
      // Two fingers = pinch to zoom; one finger = orbit. Track every pointer so
      // both work on touch devices (mobile has no wheel to zoom with).
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragging = true;
        lastX = e.clientX; lastY = e.clientY;
      } else if (pointers.size === 2) {
        dragging = false;
        const [a, b] = [...pointers.values()];
        pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
      }
      try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    const handleMove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      if (pointers.size === 2) {
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDist > 0) zoom((d - pinchDist) * 0.03);
        pinchDist = d;
      } else if (pointers.size === 1 && dragging) {
        orbit(e.clientX - lastX, e.clientY - lastY);
        lastX = e.clientX; lastY = e.clientY;
      }
    };
    canvas.addEventListener("pointermove", handleMove);
    window.addEventListener("pointermove", handleMove);
    const clearPointer = (e) => { pointers.delete(e.pointerId); dragging = pointers.size === 1; };
    canvas.addEventListener("pointerup", clearPointer);
    canvas.addEventListener("pointercancel", clearPointer);
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); zoom(e.deltaY > 0 ? 0.3 : -0.3); }, { passive: false });

    async function bake() {
      await ensureTHREE();
      if (!renderer) await init();
      // Save exactly what the thumbnail preview shows: the hat by itself.
      if (!modelObj) return null;
      if (!thumbRenderer) {
        const dataUrl = renderer.domElement.toDataURL("image/png");
        const blob = await (await fetch(dataUrl)).blob();
        return api("/api/hardcore-hat-upload", { method: "POST", headers: { "content-type": "image/png", "x-upload-kind": "texture" }, body: blob }).then((r) => r.url);
      }
      renderThumb();
      const dataUrl = thumbRenderer.domElement.toDataURL("image/png");
      const blob = await (await fetch(dataUrl)).blob();
      return api("/api/hardcore-hat-upload", { method: "POST", headers: { "content-type": "image/png", "x-upload-kind": "texture" }, body: blob }).then((r) => r.url);
    }

    function dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      renderer?.dispose?.();
      thumbRenderer?.dispose?.();
    }

    const ready = init();
    return { ready, loadModel, loadTexture: () => void loadTexture(), loadExisting, setPos, setThumb, setAttach, bake, dispose, state, rebaseScale };
  }

  async function loadCatalog() {
    if (!catalogCacheHydrated) {
      catalogCacheHydrated = true;
      try {
        const cached = JSON.parse(localStorage.getItem(CATALOG_CACHE_KEY) || "[]");
        if (Array.isArray(cached) && cached.length) {
          items = cached.map((item) => ({ ...item, owned: Boolean(item.is_default), can_edit: false }));
          ownedIds = new Set(items.filter((item) => item.is_default).map((item) => item.item_id));
          publishCatalogOwnership();
          renderCatalog();
        }
      } catch {}
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let data;
      try { data = await api("/api/catalog", { signal: controller.signal }); }
      finally { clearTimeout(timeout); }
      items = data.items || [];
      ownedIds = new Set(items.filter((i) => i.owned).map((i) => i.item_id));
      publishCatalogOwnership();
      try {
        localStorage.setItem(CATALOG_CACHE_KEY, JSON.stringify(items.map(({ owned, can_edit, ...item }) => item)));
      } catch {}
      renderCatalog();
    } catch (err) {
      console.error("Catalog load failed", err);
      if (!items.length && gridRow) {
        const message = document.createElement("div");
        message.className = "catalog-load-error";
        message.setAttribute("role", "status");
        message.innerHTML = '<span>Shop connection failed. Check your connection and try again.</span> <button type="button">Retry</button>';
        gridRow.replaceChildren(message);
        message.querySelector("button").addEventListener("click", () => {
          message.querySelector("button").disabled = true;
          message.querySelector("button").textContent = "Loading…";
          loadCatalog();
        });
      }
    }
  }

  // Wire the search box, search button and sort dropdown on the catalog page so
  // they drive the rendered grid.
  const CATEGORY_TITLES = {
    all: "Featured Items on Webblox",
    faces: "Faces on Webblox",
    shirts: "Shirts on Webblox",
    pants: "Pants on Webblox",
    accessories: "Accessories on Webblox",
    bundles: "Bundles on Webblox",
  };

  // Browse-by-Category sidebar: clicking a category narrows the grid and
  // updates the page heading + active highlight.
  function setupCategories() {
    const title = document.querySelector(".pageTitle-0-2-70");
    const refreshActive = () => {
      document.querySelectorAll(".cat-link[data-cat]").forEach((p) => {
        const active = p.dataset.cat === activeCategory;
        p.style.color = active ? "#00a2ff" : "";
        p.style.fontWeight = active ? "bold" : "";
        p.classList.toggle("active", active);
      });
    };
    const apply = () => {
      if (title) title.textContent = CATEGORY_TITLES[activeCategory] || CATEGORY_TITLES.all;
      refreshActive();
      const categorySelect = document.querySelector("select.select-0-2-53");
      if (categorySelect) categorySelect.value = activeCategory;
      currentPage = 1;
      renderCatalog();
    };
    const accessoriesLink = document.querySelector('.cat-link[data-cat="accessories"]');
    if (accessoriesLink) {
      accessoriesLink.textContent = "Accessories";
      if (!document.querySelector('.cat-link[data-cat="bundles"]')) {
        accessoriesLink.closest(".itemDiv-0-2-61")?.insertAdjacentHTML(
          "afterend",
          '<div class="separator-0-2-65"></div><div class="itemDiv-0-2-61"><p class="mb-0 mt-0 cat-link" data-cat="bundles">Bundles</p></div>'
        );
      }
    }
    if (title) title.textContent = CATEGORY_TITLES[activeCategory] || CATEGORY_TITLES.all;
    document.querySelectorAll(".cat-link[data-cat]").forEach((p) => {
      p.addEventListener("click", () => {
        activeCategory = p.dataset.cat || "all";
        apply();
      });
    });
    refreshActive();
  }

  // Hide owned items checkbox below the "Browse by Category" sidebar.
  function setupHideOwned() {
    const panel = document.querySelector(".filters-section");
    if (!panel) return;
    let label = document.querySelector(".shop-hide-owned");
    if (!label) {
      label = document.createElement("label");
      label.className = "shop-hide-owned";
      label.innerHTML = `<input type="checkbox"><span>Hide owned items</span>`;
      label.querySelector("input").addEventListener("change", (e) => {
        hideOwned = e.target.checked;
        renderCatalog();
      });
    } else {
      label.querySelector("input").checked = hideOwned;
    }
    if (label.parentNode !== panel) panel.appendChild(label);
  }

  function setupSearch() {
    const searchBtn = document.querySelector("button.buttons_legacyButton__vUgL2");
    let input = document.querySelector("input.input-0-2-52, input.searchInput-0-2-29");
    if (!input) {
      // Fallback: any text input in the catalog toolbar area.
      const box = document.querySelector(".catalogContainer-0-2-48 input[type='text']") ||
        document.querySelector(".catalogContainer-0-2-48 input");
      input = box || null;
    }
    const sortSelect = document.querySelector("select.select-0-2-77, .sortWrapper select");
    const categorySelect = document.querySelector("select.select-0-2-53");
    const filterToggle = document.getElementById("search-options-button");
    const filterPanel = document.getElementById("search-options");

    const run = () => {
      currentPage = 1;
      if (input) searchQuery = input.value;
      renderCatalog();
    };
    if (input) input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
    if (searchBtn) searchBtn.addEventListener("click", (e) => { e.preventDefault(); run(); });
    if (sortSelect) sortSelect.addEventListener("change", () => {
      sortKey = sortSelect.value;
      currentPage = 1;
      renderCatalog();
    });
    if (categorySelect) categorySelect.addEventListener("change", () => {
      activeCategory = categorySelect.value || "all";
      document.querySelectorAll(".cat-link[data-cat]").forEach((link) => {
        const active = link.dataset.cat === activeCategory;
        link.classList.toggle("active", active);
        link.style.color = active ? "#00a2ff" : "";
        link.style.fontWeight = active ? "bold" : "";
      });
      const title = document.querySelector(".pageTitle-0-2-70");
      if (title) title.textContent = CATEGORY_TITLES[activeCategory] || CATEGORY_TITLES.all;
      currentPage = 1;
      renderCatalog();
    });
    if (filterToggle && filterPanel) filterToggle.addEventListener("click", () => {
      const open = filterPanel.classList.toggle("filters-open");
      filterToggle.setAttribute("aria-expanded", String(open));
    });
    document.querySelectorAll('input[name="catalog-price"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        priceMode = radio.value;
        currentPage = 1;
        renderCatalog();
      });
    });
    const minInput = document.querySelector("[data-catalog-min]");
    const maxInput = document.querySelector("[data-catalog-max]");
    const applyPrice = document.querySelector("[data-catalog-price-apply]");
    if (applyPrice) applyPrice.addEventListener("click", () => {
      minPrice = minInput?.value !== "" ? Math.max(0, Number(minInput.value) || 0) : null;
      maxPrice = maxInput?.value !== "" ? Math.max(0, Number(maxInput.value) || 0) : null;
      currentPage = 1;
      renderCatalog();
    });
  }

  // A user can upload UGC accessories if their username is on the allowed list
  // (ugc-list.js) or they are the project creator/owner, matching the
  // server-side rule. Being able to upload is separate from being an admin/owner
  // who can also delete or restore items.
  // The server, with its trusted identity headers, is the ground truth for who
  // may upload/delete. Ask it directly (it returns 200 for every visitor) and
  // OR the result in so the upload button appears whenever the server would
  // actually accept the upload — even if getUser()/getCreatedBy() are slow or
  // report a different account name than the hardcoded "hardcore".
  let serverRolePromise;
  const serverRole = () => serverRolePromise ||= fetch("/api/catalog/who-am-i")
    .then((r) => r.ok ? r.json().catch(() => null) : null)
    .catch(() => null);

  async function resolveOwner() {
    const srv = await serverRole();
    if (srv && srv.canUpload) return true;
    const [user, creator] = await Promise.all([
      getUser(),
      Promise.resolve(window.websim?.getCreatedBy?.()).then((c) => c || null).catch(() => null),
    ]);
    const username = String(user?.username || "").trim().toLowerCase();
    const creatorName = String(creator?.username || "").trim().toLowerCase();
    if (creatorName !== "" && username === creatorName) return true;
    const ugc = (window.UGC_ALLOWED_USERS || []).map((u) => String(u).trim().toLowerCase());
    return ugc.includes(username);
  }

  // True only if the signed-in user is on the UGC admin list (ugc-list.js).
  // Ownership/creation alone does NOT grant admin powers, so a non-UGC-admin
  // (e.g. whoever owns a remix) never sees deleted hats or the delete button.
  async function resolveAdmin() {
    const srv = await serverRole();
    if (srv && srv.canDelete) return true;
    const user = await getUser();
    const username = String(user?.username || "").trim().toLowerCase();
    const admins = (window.UGC_ADMIN_USERS || []).map((u) => String(u).trim().toLowerCase());
    return admins.includes(username);
  }

  // Admin-only section under the catalog grid: lists soft-deleted items so
  // they can be restored. Always visible to admins so it's discoverable, not
  // just when something happens to be deleted.
  async function loadDeleted() {
    if (!isAdminUser) return;
    try {
      const data = await api("/api/catalog/deleted");
      const del = data.items || [];
      const rows = del.length
        ? del.map((item) => `
            <div class="shop-restore-row">
              <span>${item.name} <small>(by ${item.owner_name || "hardcore"})</small></span>
              <button class="shop-btn shop-btn-ghost" data-restore="${item.item_id}">Restore</button>
            </div>`).join("")
        : `<div class="shop-restore-row"><span>No deleted items.</span></div>`;
      const panel = document.createElement("div");
      panel.className = "shop-admin-panel";
      panel.innerHTML = `<h4>Deleted hats (admin)</h4>${rows}`;
      const gridCol = gridRow ? gridRow.closest(".col-12") : null;
      if (gridRow && gridCol) {
        gridCol.appendChild(panel);
      } else if (gridRow) {
        gridRow.after(panel);
      } else {
        document.querySelector(".catalogContainer-0-2-48")?.appendChild(panel);
      }
      panel.querySelectorAll("[data-restore]").forEach((b) => b.addEventListener("click", async () => {
        try {
          await api("/api/catalog/restore", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ item_id: b.dataset.restore }) });
          await loadDeleted();
          toast("Hat restored");
          await loadCatalog();
        } catch (err) { toast(err.message, false); }
      }));
    } catch (err) { console.error("loadDeleted failed", err); }
  }

  // True only for the actual project owner / "hardcore" — the one person who
  // may also retitle built-in game items (name/price/creator only).
  async function resolveOwnerOnly() {
    const srv = await serverRole();
    if (srv && srv.isOwner) return true;
    const [user, creator] = await Promise.all([
      getUser(),
      Promise.resolve(window.websim?.getCreatedBy?.()).then((c) => c || null).catch(() => null),
    ]);
    const username = String(user?.username || "").trim().toLowerCase();
    const creatorName = String(creator?.username || "").trim().toLowerCase();
    if (creatorName !== "" && username === creatorName) return true;
    return username === "hardcore";
  }

// --- UGC creator applications ---

  // Current visitor's own application status, so the "Be an UGC creator"
  // button reflects it (pending/approved/rejected / already a creator).
  async function loadMyRequest() {
    try {
      const data = await api("/api/catalog/ugc-my-request");
      return data.request || null;
    } catch { return null; }
  }

  async function refreshRequestButton() {
    const ugcBtn = document.getElementById("catalog-ugc-apply-btn") || document.getElementById("catalog-ugc-request-btn");
    if (!ugcBtn) return;
    if (isOwnerUser) { ugcBtn.hidden = true; return; }
    ugcBtn.hidden = false;
    const req = await loadMyRequest();
    if (req && req.status === "pending") {
      ugcBtn.textContent = "Application pending";
      ugcBtn.disabled = true;
    } else if (req && req.status === "approved") {
      ugcBtn.textContent = "Application approved";
      ugcBtn.disabled = true;
    } else {
      ugcBtn.textContent = "Apply";
      ugcBtn.disabled = false;
    }
  }

  // Panel where a visitor writes why they want to become a UGC creator.
  function openUgcRequest() {
    const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    showOverlay(`
      <div class="shop-card">
        <h3>Be an UGC creator</h3>
        <p>Tell us why you'd like to design and sell items in the Avatar Shop. An admin or the game owner will review your request.</p>
        <div class="shop-field"><label>Why do you want to be a UGC creator?</label><textarea id="ugc-reason" rows="4" maxlength="500" style="width:100%;padding:8px 10px;border:1px solid #ced4da;border-radius:0;font-size:14px;font-family:inherit;box-sizing:border-box;resize:vertical;" placeholder="e.g. I make hats for my own games and would love to share them here."></textarea></div>
        <p class="shop-msg"></p>
        <div class="shop-row">
          <button class="shop-btn shop-btn-ghost" data-close>Cancel</button>
          <button class="shop-btn shop-btn-primary" data-ugc-submit>Submit request</button>
        </div>
      </div>`);
    const msg = overlay.querySelector(".shop-msg");
    const submit = overlay.querySelector("[data-ugc-submit]");
    overlay.querySelector("[data-close]").addEventListener("click", hideOverlay);
    submit.addEventListener("click", async () => {
      const reason = overlay.querySelector("#ugc-reason").value.trim();
      if (reason.length < 10) { msg.textContent = "Please write at least a few sentences."; msg.className = "shop-msg err"; return; }
      submit.disabled = true;
      msg.textContent = "Submitting…";
      msg.className = "shop-msg";
      try {
        await api("/api/catalog/ugc-request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason }) });
        hideOverlay();
        refreshRequestButton();
        toast("Request sent! Hopes an admin approves you!");
      } catch (err) {
        msg.textContent = err.message;
        msg.className = "shop-msg err";
        submit.disabled = false;
      }
    });
  }

  // Admin/owner panel: review UGC applications (who + what they wrote) and
  // manage the UGC creator permission list (add / remove) directly.
  function loadUgcAdminPanel() {
    if (!isAdminUser && !isOwnerUser) return;
    (async () => {
      try {
        const panel = document.createElement("div");
        panel.className = "shop-admin-panel";
        panel.id = "ugc-admin-panel";
        const render = async () => {
          const data = await api("/api/catalog/ugc-requests");
          const reqs = data.requests || [];
          const pending = reqs.filter((r) => r.status === "pending");
          const decided = reqs.filter((r) => r.status !== "pending");
          const members = data.members || [];

          const reqRows = pending.length
            ? pending.map((r) => `
                <div class="shop-restore-row">
                  <div style="min-width:0;">
                    <strong>${esc(r.username)}</strong> <small style="color:#888;">${esc(new Date(r.created_at).toLocaleString())}</small>
                    <div style="color:#555;font-size:13px;margin:2px 0 6px;">${esc(r.reason)}</div>
                  </div>
                  <div class="shop-admin-actions" style="flex:0 0 auto;">
                    <button class="shop-btn shop-btn-own" data-appr="${esc(r.username)}">Approve</button>
                    <button class="shop-btn shop-btn-ghost" data-rej="${esc(r.username)}">Reject</button>
                  </div>
                </div>`).join("")
            : `<div class="shop-restore-row"><span>No pending applications.</span></div>`;

          const decidedRows = decided.length
            ? decided.map((r) => `
                <div class="shop-restore-row">
                  <span><strong>${esc(r.username)}</strong> — <span style="color:${r.status === "approved" ? "#28a745" : "#dc3545"};">${r.status}</span> <small style="color:#888;">(${esc(new Date(r.created_at).toLocaleString())})</small></span>
                </div>`).join("")
            : "";

          const memberRows = members.length
            ? members.map((m) => `
                <div class="shop-restore-row">
                  <span><strong>${esc(m.username)}</strong> <small style="color:#888;">${m.allowed ? "creator" : "revoked"}</small></span>
                  <button class="shop-btn shop-btn-ghost" data-togglerole="${esc(m.username)}" data-allowed="${m.allowed ? "1" : "0"}">${m.allowed ? "Remove permission" : "Add permission"}</button>
                </div>`).join("")
            : `<div class="shop-restore-row"><span>No manually managed creators.</span></div>`;

          panel.innerHTML = `
            <h4>UGC creator applications</h4>
            ${reqRows}
            ${decidedRows ? `<h4 style="margin-top:12px;">History</h4>${decidedRows}` : ""}
            <h4 style="margin-top:12px;">UGC creators (permission)</h4>
            ${memberRows}
            <div class="shop-restore-row" style="flex-wrap:wrap;gap:8px;">
              <span>Add creator by username:</span>
              <input id="ugc-add-name" style="flex:1;min-width:120px;padding:6px 8px;border:1px solid #ccc;border-radius:0;font-size:13px;" placeholder="username">
              <button class="shop-btn shop-btn-primary" data-addrole>Add permission</button>
            </div>`;
          panel.querySelectorAll("[data-appr]").forEach((b) => b.addEventListener("click", () => review(b.dataset.appr, "approve")));
          panel.querySelectorAll("[data-rej]").forEach((b) => b.addEventListener("click", () => review(b.dataset.rej, "reject")));
          panel.querySelectorAll("[data-togglerole]").forEach((b) => b.addEventListener("click", () => toggleRole(b.dataset.togglerole, b.dataset.allowed === "1" ? "remove" : "add")));
          const addBtn = panel.querySelector("[data-addrole]");
          if (addBtn) addBtn.addEventListener("click", async () => {
            const name = (panel.querySelector("#ugc-add-name").value || "").trim();
            if (!name) { toast("Enter a username", false); return; }
            try {
              await api("/api/catalog/ugc-role", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: name, action: "add" }) });
              toast("Permission added");
              await render();
            } catch (err) { toast(err.message, false); }
          });
          async function review(username, action) {
            try {
              await api("/api/catalog/ugc-review", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, action }) });
              toast(action === "approve" ? "Application approved" : "Application rejected");
              if (action === "approve") refreshRequestButton();
              await render();
            } catch (err) { toast(err.message, false); }
          }
          async function toggleRole(username, action) {
            try {
              await api("/api/catalog/ugc-role", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username, action }) });
              toast(action === "add" ? "Permission added" : "Permission removed");
              refreshRequestButton();
              await render();
            } catch (err) { toast(err.message, false); }
          }
        };
        await render();
        const visibleHost = document.getElementById("catalog-reference-host");
        if (visibleHost) visibleHost.insertAdjacentElement("afterend", panel);
        else {
          const gridCol = gridRow ? gridRow.closest(".col-12") : null;
          if (gridRow && gridCol) gridCol.appendChild(panel);
          else if (gridRow) gridRow.after(panel);
          else document.querySelector(".catalogContainer-0-2-48")?.appendChild(panel);
        }
      } catch (err) { console.error("loadUgcAdminPanel failed", err); }
    })();
  }

  const esc = (v) => String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

  setupCategories();
  setupHideOwned();
  setupSearch();
  window.__webbloxOpenItem = (itemId) => {
    const item = items.find((candidate) => String(candidate.item_id) === String(itemId));
    if (!item) return false;
    openBuy(item);
    return true;
  };
  const catalogLoad = loadCatalog();

  (async () => {
    [isOwnerUser, isAdminUser, isOwnerOnly] = await Promise.all([resolveOwner(), resolveAdmin(), resolveOwnerOnly()]);
    window.__webbloxOpenUpload = openUpload;
    window.__webbloxOpenAccessoryUpload = () => openHatForm(null);
    window.__webbloxOpenBundleUpload = openBundleForm;
    window.__webbloxOpenClothingUpload = (type) => openClothingForm(type);
    applyUploadButtons();
    refreshRequestButton();
    if (isAdminUser || isOwnerUser) loadUgcAdminPanel();
    renderCatalog();
    await catalogLoad;
    loadDeleted();
  })();

  // Refresh the owner/admin identity a few times after boot: the websim user
  // SDK can settle a beat after the shop script runs, which would make a real
  // uploader (e.g. the "hardcore" owner) briefly look like a viewer and hide
  // the upload button. Re-deriving it keeps the button reliably visible.
  (function recheckIdentity() {
    let attempts = 0;
    const poll = setInterval(async () => {
      if (isOwnerUser && isAdminUser && isOwnerOnly) { clearInterval(poll); return; }
      if (attempts++ >= 30) { clearInterval(poll); return; }
      const [owner, admin, ownerOnly] = await Promise.all([resolveOwner(), resolveAdmin(), resolveOwnerOnly()]);
      if (owner && !isOwnerUser) {
        isOwnerUser = true;
        window.__missingUpload = false;
        applyUploadButtons(true);
        refreshRequestButton();
      }
      if (admin && !isAdminUser) {
        isAdminUser = true;
        if (isOwnerUser) await loadDeleted();
        if (document.getElementById("ugc-admin-panel") === null) loadUgcAdminPanel();
      }
      if (ownerOnly && !isOwnerOnly) {
        isOwnerOnly = true;
        if (isAdminUser || isOwnerUser) loadCatalog();
      }
    }, 800);
  })();

  // Show/hide the sidebar slow upload button and the top-of-grid button, and
  // rebuild the top button if it wasn't inserted yet (grid may still be
  // mid-parse on this archived page). Call after identity changes.
  function applyUploadButtons(forcePlace = false) {
    ensureSidebarButton();
    const btn = document.getElementById("catalog-upload-btn");
    const bundleBtn = document.getElementById("catalog-bundle-upload-btn");
    const ugcBtn = document.getElementById("catalog-ugc-request-btn");
    if (btn) btn.hidden = !(isOwnerUser || isAdminUser);
    if (bundleBtn) bundleBtn.hidden = !(isOwnerUser || isAdminUser);
    if (ugcBtn) ugcBtn.hidden = isOwnerUser || isAdminUser;
    // Keep the upload actions in the sidebar; remove any stale top-of-grid upload control.
    document.querySelectorAll(".shop-upload-top").forEach((el) => el.remove());
  }

  // Recreate the item, bundle, and creator buttons if the catalog page re-parses.
  function ensureSidebarButton() {
    const visibleHost = document.getElementById("catalog-reference-host");
    if (visibleHost && !document.getElementById("catalog-creator-actions")) {
      const actions = document.createElement("div");
      actions.id = "catalog-creator-actions";
      actions.style.cssText = "display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding:10px 16px;background:#f2f4f5";
      actions.innerHTML = `
        <button type="button" class="shop-upload-btn" id="catalog-create-accessory-btn"${isOwnerUser || isAdminUser ? "" : " hidden"}>Create accessory</button>
        <button type="button" class="shop-upload-btn" id="catalog-create-bundle-btn"${isOwnerUser || isAdminUser ? "" : " hidden"}>Create bundle</button>
        <button type="button" class="shop-upload-btn" data-create-clothing="face"${isOwnerUser || isAdminUser ? "" : " hidden"}>Create face</button>
        <button type="button" class="shop-upload-btn" data-create-clothing="shirt"${isOwnerUser || isAdminUser ? "" : " hidden"}>Create shirt</button>
        <button type="button" class="shop-upload-btn" data-create-clothing="pants"${isOwnerUser || isAdminUser ? "" : " hidden"}>Create pants</button>
        <button type="button" class="shop-upload-btn" id="catalog-ugc-apply-btn"${isOwnerUser || isAdminUser ? " hidden" : ""}>Apply</button>`;
      visibleHost.insertAdjacentElement("beforebegin", actions);
      actions.querySelector("#catalog-create-accessory-btn").addEventListener("click", () => {
        if (typeof window.__webbloxOpenAccessoryUpload === "function") window.__webbloxOpenAccessoryUpload();
      });
      actions.querySelector("#catalog-create-bundle-btn").addEventListener("click", () => {
        if (typeof window.__webbloxOpenBundleUpload === "function") window.__webbloxOpenBundleUpload();
      });
      actions.querySelectorAll("[data-create-clothing]").forEach((button) => button.addEventListener("click", () => {
        if (typeof window.__webbloxOpenClothingUpload === "function") window.__webbloxOpenClothingUpload(button.dataset.createClothing);
      }));
      actions.querySelector("#catalog-ugc-apply-btn").addEventListener("click", () => openUgcRequest());
    }
    const panel = document.querySelector(".wrapper-0-2-58");
    if (!panel) return;
    if (!document.getElementById("catalog-upload-btn")) {
      const u = document.createElement("button");
      u.type = "button";
      u.className = "shop-upload-btn shop-upload-btn-block";
      u.id = "catalog-upload-btn";
      u.textContent = "+ Upload item";
      if (!isOwnerUser && !isAdminUser) u.hidden = true;
      u.addEventListener("click", () => window.__webbloxOpenUpload && window.__webbloxOpenUpload());
      panel.insertAdjacentElement("afterend", u);
    }
    if (!document.getElementById("catalog-bundle-upload-btn")) {
      const u = document.createElement("button");
      u.type = "button";
      u.className = "shop-upload-btn shop-upload-btn-block";
      u.id = "catalog-bundle-upload-btn";
      u.textContent = "+ Upload R6 bundle";
      if (!isOwnerUser && !isAdminUser) u.hidden = true;
      u.addEventListener("click", () => window.__webbloxOpenBundleUpload && window.__webbloxOpenBundleUpload());
      document.getElementById("catalog-upload-btn")?.insertAdjacentElement("afterend", u);
    }
    if (!document.getElementById("catalog-ugc-request-btn")) {
      const u = document.createElement("button");
      u.type = "button";
      u.className = "shop-upload-btn shop-upload-btn-block shop-ugc-request-btn";
      u.id = "catalog-ugc-request-btn";
      u.textContent = "Be an UGC creator";
      u.hidden = isOwnerUser;
      u.addEventListener("click", () => openUgcRequest());
      panel.insertAdjacentElement("afterend", u);
    }
  }

  // A visible "+ Upload item" button right above the catalog grid (in addition
  // to the one in the sidebar, which can sit well below the fold on small
  // screens and be easy to miss).
  function placeUploadButton() {
    // The grid container can still be mid-parse on this large archived page;
    // keep trying until it's actually in the DOM so the button reliably lands.
    const gridClosure = () => document.querySelector(".catalogContainer-0-2-48");
    let attempts = 0;
    const place = () => {
      const grid = gridClosure();
      if (!grid) {
        if (attempts++ < 60) setTimeout(place, 250);
        return;
      }
      let wrap = document.querySelector(".shop-upload-top");
      if (wrap) return;
      wrap = document.createElement("div");
      wrap.className = "shop-upload-top";
      wrap.style.cssText = "text-align:right;margin:6px 0 10px;";
      const u = document.createElement("button");
      u.type = "button";
      u.className = "shop-upload-btn";
      u.id = "catalog-upload-btn-top";
      u.textContent = "+ Upload item";
      u.addEventListener("click", () => window.__webbloxOpenUpload && window.__webbloxOpenUpload());
      wrap.appendChild(u);
      grid.insertBefore(wrap, grid.firstChild);
    };
    place();
  }
})();
