// Tratti YouTube per esercizio: video:inizio:fine in secondi, in ordine di preferenza.
// Se un video non parte l'app passa al successivo, poi all'animazione. I video restano su YouTube, qui c'è solo il loro codice.
const VIDEOS = Object.fromEntries(`cav-muro CRgmHELYh3A:8:28 Gs4AyvJpG1M:1:14
cav-rialzi Uyg2QR1WAq8:0:8 7ti1VEuyyBQ:14:24
cav-polpaccio viVI2Jz_b-E:14:36 EFnLllHNbQQ:4:22
cav-soleo D9QiY_FejM0:14:26 zwV-c6ADUb4:5:24
fem-slanci GinuzbN5tbE:6:26 A2x0oG58nD8:14:24
fem-inchino IFAIJFLMp-M:14:26 n8Qn7zwpPmk:4:16
fem-cane pA7xyM3S7LI:14:26 xHyQe1jfXE8:3:14
fem-piega xHazy-ZcsKE:14:38 2s2t3mEYZNo:13:20
fem-supino Il1L75v6gq0:16:36 Wgv6GL5W0ww:8:14
fem-muro lL6wF4MQjy8:112:176
fle-allungo Ma2Mpin0Uow:6:28 XA3psofvSPE:1:12
fle-tallone 6Iw8TBPICEg:4:19 -dtvAxibgYQ:9:25
fle-ponte S_8YVdctfFQ:6:19 KI6fjDqGZh4:1:13
fle-affondo hscXjknpoCs:14:23 VwyFi2vpMO0:7:21
fle-couch 3bWWW81IbPI:14:25 -n-tUFabdV0:6:24
fle-quad XBLIiQS5RQI:7:23 uctHUU8Iy90:1:14
glu-cerchi NNiAArqM8Is:6:35 54ULatsBctM:14:26
glu-9090 _I6vFSlcyPY:14:23 1EIjRpIrBIA:3:25
glu-quattro VgjgTGnBkx0:15:38 Wt24Nxp3x_c:4:15
glu-piccione m3Z4KLBfKFo:14:25 HSE2XCoMosk:33:41
glu-petto fn4mvdFIf8k:14:25 LugNxxfIdvo:11:30
glu-squat wwMlpHh3qVw:14:25 D3zYzIlbjXM:7:23
add-cossack xXwdKm5uLAM:14:24 6JKXuqmAYRI:10:38
add-slanci JgWy6t0ZJoU:1:13 G8GOwuwzmoA:14:26
add-farfalla 4xweyzS7Rno:11:28 5A9mWxYxhGA:9:23
add-laterale O-ASSBN_5pQ:6:35 zic8EezO6pM:5:29
add-rana VBMhdjfG-7M:14:36 SR0AvYTfbd4:1:12
tor-gatto _tXe5N6-MgM:14:25 104A9N0njsI:3:28
tor-rotazione RDKH2bhrdJk:1:13 KYKNNH6jpn4:1:11
tor-bambino 7sCNw5OK3mw:14:25 GRUbJjv8tBs:4:28
tor-panca 6ITkJVpqnCQ:1:23 bNqGuS23e4Y:14:25
spa-scivolate GkOvo99QzKg:1:13 uRWOWxfmqGQ:1:8
spa-cerchi OV6toXTWzR8:1:25 vPDvVzEjijQ:0:7
spa-sbarra 6ZrUNF88TqQ:9:16 mKyQLxh30lM:3:23
spa-laterale FCbkw3M9LrI:1:9 GqwRVU_lfJY:1:7
pet-scapole N0nQbEhAINE:1:11 8_seWDsBzXo:3:17
pet-aperture AsMMF3YWIIM:6:27 VlPmrlYZco8:2:16
pet-stipite 5TaP5pQSNjI:14:25 krLkuzHZwB8:5:28
pet-mani UdU4XnU855Q:3:24 crnw1IKWNZY:12:23
pet-asciugamano omeww85Mhkw:11:42 -YFWrYkJVBs:26:39
pol-quattro aXRX1Cq4UeM:0:16 t3wGeSV2I88:1:18
pol-cerchi IJvS9bYl_cs:10:38 rEgFGhiuPyc:14:33
pol-dorso LPw6XB61I24:9:28
pol-dita wSFpeGkF3fs:14:25 E4EKcDKno1c:1:24
y-lFNw0nrXgxY lFNw0nrXgxY:14:24
y-m09v8bIdlAM m09v8bIdlAM:14:24
y-aJlXAHAkk_w aJlXAHAkk_w:14:36
y-OaWo4RYgZG4 OaWo4RYgZG4:14:36
y-wEPhH9z-cpY wEPhH9z-cpY:14:35
y-s9pDxIYlzQk s9pDxIYlzQk:14:35
y-wz8yFyei_Gg wz8yFyei_Gg:14:36
y-6rR9jM_e2SM 6rR9jM_e2SM:14:27
y-Hz9ZvjmXw7o Hz9ZvjmXw7o:14:30
y-SDJWlA78OiE SDJWlA78OiE:14:25
y-vqc9edlwMoo vqc9edlwMoo:14:25
y-mj1op_0p7tI mj1op_0p7tI:14:25
y-o2ZXxelViqM o2ZXxelViqM:14:25
y-Il7BBgi1Jds Il7BBgi1Jds:14:25
y-0dfMJ4EyGis 0dfMJ4EyGis:14:25
y-JzCbWKSplWs JzCbWKSplWs:14:30
y--TmHCbZ-6XY -TmHCbZ-6XY:14:25
y-ZmIbA-kLw6g ZmIbA-kLw6g:14:25
y-ESiJfAYkbNg ESiJfAYkbNg:14:25
y-G8GOwuwzmoA G8GOwuwzmoA:14:26
y-KfCYr4IaKvM KfCYr4IaKvM:14:23
y-6RuHrpxrzlY 6RuHrpxrzlY:14:28
y-hFGfr4CV-qs hFGfr4CV-qs:14:22
y-FRkG4mY-P2U FRkG4mY-P2U:14:28
y-RD0M6RtKsVw RD0M6RtKsVw:14:24
y-o_zHULzdHEk o_zHULzdHEk:14:25
y-wQrI-KPWreI wQrI-KPWreI:14:27
y-dx5Q07DIcHs dx5Q07DIcHs:14:27
y-v-zx2KU3tAg v-zx2KU3tAg:14:27
y-LhXnteEjnbw LhXnteEjnbw:14:25
y-sDo4EIMdWQw sDo4EIMdWQw:14:25
y-0wP-ACtaZmE 0wP-ACtaZmE:14:33
y-44XRvMezRk0 44XRvMezRk0:14:21
y-erBGilLxJgU erBGilLxJgU:14:34
y-OPGkLUq65ag OPGkLUq65ag:14:30
y-O76Bubh-84s O76Bubh-84s:14:34
y-roiYvX0d3rM roiYvX0d3rM:14:34
y-H8P5yvL7q34 H8P5yvL7q34:14:39
y-paqfvHciOTs paqfvHciOTs:14:38
y-54ULatsBctM 54ULatsBctM:14:26
y-49EQ5UQJ4yM 49EQ5UQJ4yM:14:25
y-As45r7AEGs8 As45r7AEGs8:14:25
y-dxH7xejXRoU dxH7xejXRoU:14:25
y-zAGtYfclEdo zAGtYfclEdo:14:25
y-ewrqdxJ0BF4 ewrqdxJ0BF4:14:25
y-t52pYQzTfo0 t52pYQzTfo0:14:25
y-V7tnmLBjyr0 V7tnmLBjyr0:14:24
y-TAWjEAbopKs TAWjEAbopKs:14:39
y-WreOaDFCENI WreOaDFCENI:14:25
y-xG8fAGw8w3Y xG8fAGw8w3Y:14:34
y-x4B4eGzo4ME x4B4eGzo4ME:14:31
y-JL-A2U7bhhM JL-A2U7bhhM:14:25
y-bNqGuS23e4Y bNqGuS23e4Y:14:25
y-gYNO3OYWkpE gYNO3OYWkpE:14:25
y-6mtrtn7Z3Bo 6mtrtn7Z3Bo:14:25
y--OCqZevoVPM -OCqZevoVPM:14:25
y-rtQL5rF1fyU rtQL5rF1fyU:14:25
y-OwOZrJ_ec7w OwOZrJ_ec7w:14:27
y-HwNjGqA54Cs HwNjGqA54Cs:14:29
y-D9uqH3aL09w D9uqH3aL09w:14:25
y-pJ-vGyiymvw pJ-vGyiymvw:14:25
y-9WbuJeeHdF4 9WbuJeeHdF4:14:27
y-8C_v-rz4t_k 8C_v-rz4t_k:14:25
y-b4nYWKQ_9ns b4nYWKQ_9ns:14:22
y-EqhQaukwRaM EqhQaukwRaM:14:22
y-EKhwBoKMm-c EKhwBoKMm-c:14:26
y-tkxzXE70xMk tkxzXE70xMk:14:32
y-Zr4nzhFQKtA Zr4nzhFQKtA:14:27
y-d50TF_8Wvv4 d50TF_8Wvv4:14:39
y-vB2SCMJPXp8 vB2SCMJPXp8:14:26
y-6sx9hFoP1lg 6sx9hFoP1lg:14:38
y-wDs--jm2jho wDs--jm2jho:14:30
y-hOLQd1-9OwQ hOLQd1-9OwQ:14:30
y-a7MZNpTiqxw a7MZNpTiqxw:14:39
y-RSJfJ793m0I RSJfJ793m0I:14:24
y-rkb_lOtTx-U rkb_lOtTx-U:14:21
y-W2k8DMxK7zI W2k8DMxK7zI:14:25
y-siK37i0QDvA siK37i0QDvA:14:25
y-4lNJ9Mqeagw 4lNJ9Mqeagw:14:24
y-VRmDGjgJtww VRmDGjgJtww:14:22
y-2DlMhr-gY60 2DlMhr-gY60:14:35
y-XzOD_y7uVEU XzOD_y7uVEU:14:25
y-5C24Pv4ahVg 5C24Pv4ahVg:14:26
y-_P3jJbi0dog _P3jJbi0dog:14:40
y-k_JxmsQQNpQ k_JxmsQQNpQ:14:39
y-Db5kmJhIjxk Db5kmJhIjxk:14:26
y-YLypUVjZEj0 YLypUVjZEj0:14:39
y-eaetG6NgJFM eaetG6NgJFM:14:29
y-qc_3fYjgWGo qc_3fYjgWGo:14:28
y-m4f8oAE41V8 m4f8oAE41V8:14:39
y-_eQNsI91ACE _eQNsI91ACE:14:35
y-jLx4kGk9x_M jLx4kGk9x_M:14:31
y-lpBEzFQlpYo lpBEzFQlpYo:14:40
y-_kTB1ilKMuA _kTB1ilKMuA:14:34
y-rn05vS47b6k rn05vS47b6k:14:39
y-bpdav7vOpDw bpdav7vOpDw:14:26
y-rEgFGhiuPyc rEgFGhiuPyc:14:33
y-wRYhy9lBL0o wRYhy9lBL0o:14:25
y-3ssuVYbEwM8 3ssuVYbEwM8:14:38
y-mveTEZvyxIY mveTEZvyxIY:14:25
y-UYHCSXax8Qc UYHCSXax8Qc:14:21
y-UOTmcyLAfA0 UOTmcyLAfA0:14:21
y-lwSExRmYENQ lwSExRmYENQ:14:28
y-zHqfCkjDyXA zHqfCkjDyXA:14:30
y-x-e3GGj4O0M x-e3GGj4O0M:14:25
y-7X5BPoaGY38 7X5BPoaGY38:14:25
y-lxFJEdmh8tQ lxFJEdmh8tQ:14:26
y-Vd5O44_lrgE Vd5O44_lrgE:14:26
y-lwX-ko0-wFg lwX-ko0-wFg:14:33
y-yKj1k5SmfE4 yKj1k5SmfE4:14:33
y-jDIytIZhuxE jDIytIZhuxE:14:26
y-jT1lvBxzkTw jT1lvBxzkTw:14:26
y-WnKDbqtXR4s WnKDbqtXR4s:14:32
y-e40H2lwxRD8 e40H2lwxRD8:14:39
y-9Y8bRpzNc40 9Y8bRpzNc40:14:39
y-5_cOwOuSsxI 5_cOwOuSsxI:14:38
y-iJ8_yq9lmjM iJ8_yq9lmjM:14:39
y-PJRGjHPo0tI PJRGjHPo0tI:14:36
y-sHb_7bk6N40 sHb_7bk6N40:14:36
y-U-1HgIUZm6w U-1HgIUZm6w:14:36
y-ncVqs-An014 ncVqs-An014:14:37
y-NgCMAnKFm8U NgCMAnKFm8U:14:25
y-aHJKNKNAt48 aHJKNKNAt48:14:25
y-Rv0IddxviE0 Rv0IddxviE0:14:25
y-n85Zr_quA14 n85Zr_quA14:14:25
y-z90_c4D8ILU z90_c4D8ILU:14:24
y-1t_LbiqHLEg 1t_LbiqHLEg:14:26
y-ItXEH7wOPKI ItXEH7wOPKI:14:38
y-WAAkmOXRWBc WAAkmOXRWBc:14:22
y-eREOtn0GaG8 eREOtn0GaG8:14:24
y-SfvDxgGU1h8 SfvDxgGU1h8:14:22
y-sijXPxpFjhw sijXPxpFjhw:14:23
y-J3IakR0sO90 J3IakR0sO90:14:25
y-CKj_0TdVcsQ CKj_0TdVcsQ:14:25
y-YP411fLqsrQ YP411fLqsrQ:14:24
test-cav Clutk_VsgUY:7:22
test-squat sAH_UtSi12M:1:18
test-busto uGl-AG4C1Wc:10:18
test-ancae NQR5quF7grU:7:23
test-ancai NQR5quF7grU:7:23
test-gamba M00662zLzTc:9:22
test-ancaf AUTDRUJX_NI:8:22
test-add AWWF4nimzhk:8:28
test-alto cRitcfrN4_A:59.5:69
test-pol aXRX1Cq4UeM:0:16 t3wGeSV2I88:1:18
test-fle FIzXoyKJNkM:22:33
test-spalle H519oYmSiLY:6:11 8B5I6x1INFM:7:13
test-spalli H519oYmSiLY:12:16 8B5I6x1INFM:14:19`.split('\n').map(r => { const [k, ...v] = r.split(' '); return [k, v.map(x => { const [id, a, b] = x.split(':'); return { id, a: +a, b: +b }; })]; }));
