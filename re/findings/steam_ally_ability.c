######## 1. AllyAbility parser FUN_0048d060 ########
================= 0048d060 FUN_0048d060 size=529 =================

void __fastcall FUN_0048d060(int param_1,int param_2)

{
  char *pcVar1;
  undefined4 *puVar2;
  char cVar3;
  uint uVar4;
  char *pcVar5;
  undefined4 uVar6;
  int *piVar7;
  long lVar8;
  char *pcVar9;
  int iVar10;
  char *pcVar11;
  int *unaff_FS_OFFSET;
  void *local_30 [4];
  undefined4 local_20;
  uint local_1c;
  uint local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fb028;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_14 = uVar4;
  if (param_2 != 0) {
    pcVar9 = *(char **)(param_2 + 4);
    if (pcVar9 == (char *)0x0) {
      pcVar9 = &DAT_005a1020;
    }
    pcVar5 = pcVar9;
    do {
      cVar3 = *pcVar5;
      pcVar5 = pcVar5 + 1;
    } while (cVar3 != '\0');
    FUN_004029a0(pcVar9,(int)pcVar5 - (int)(pcVar9 + 1));
    for (puVar2 = *(undefined4 **)(param_2 + 0x18); puVar2 != (undefined4 *)0x0;
        puVar2 = (undefined4 *)puVar2[0xb]) {
      pcVar9 = (char *)*puVar2;
      pcVar5 = pcVar9;
      if (pcVar9 == (char *)0x0) {
        pcVar5 = &DAT_005a1020;
      }
      pcVar11 = "RequiredTargetState";
      if (pcVar9 == (char *)0x0) {
        iVar10 = 0;
      }
      else {
        iVar10 = puVar2[2];
      }
      pcVar1 = pcVar5 + iVar10;
      if (pcVar5 == pcVar1) {
LAB_0048d12a:
        pcVar5 = pcVar9;
        if (pcVar9 == (char *)0x0) {
          pcVar5 = &DAT_005a1020;
        }
        pcVar11 = "Cost";
        if (pcVar9 == (char *)0x0) {
          iVar10 = 0;
        }
        else {
          iVar10 = puVar2[2];
        }
        pcVar9 = pcVar5 + iVar10;
        if (pcVar5 != pcVar9) {
          do {
            if (*pcVar11 == '\0') goto LAB_0048d165;
            if (*pcVar11 != *pcVar5) goto LAB_0048d19f;
            pcVar5 = pcVar5 + 1;
            pcVar11 = pcVar11 + 1;
          } while (pcVar5 != pcVar9);
          if (*pcVar11 == '\0') {
LAB_0048d165:
            if (*pcVar5 == '\0') {
              piVar7 = _errno();
              *piVar7 = 0;
              pcVar9 = (char *)puVar2[1];
              if (pcVar9 == (char *)0x0) {
                pcVar9 = &DAT_005a1020;
              }
              lVar8 = strtol(pcVar9,(char **)0x0,10);
              *(long *)(param_1 + 0x20) = lVar8;
              _errno();
              goto LAB_0048d248;
            }
          }
        }
LAB_0048d19f:
        cVar3 = FUN_0041d090(uVar4);
        if (cVar3 == '\0') {
          cVar3 = FUN_0041d090(uVar4);
          if (cVar3 == '\0') {
            cVar3 = FUN_0041d090(uVar4);
            if (cVar3 != '\0') {
              FUN_0041d130(param_1 + 0x30);
            }
          }
          else {
            *(undefined1 *)(param_1 + 0x2c) = 1;
          }
        }
        else {
          pcVar9 = (char *)puVar2[1];
          if (pcVar9 == (char *)0x0) {
            pcVar9 = &DAT_005a1020;
          }
          local_1c = 0xf;
          local_20 = 0;
          local_30[0] = (void *)((uint)local_30[0] & 0xffffff00);
          pcVar5 = pcVar9;
          do {
            cVar3 = *pcVar5;
            pcVar5 = pcVar5 + 1;
          } while (cVar3 != '\0');
          FUN_004029a0(pcVar9,(int)pcVar5 - (int)(pcVar9 + 1));
          local_8 = 0;
          uVar6 = FUN_0043a9b0(local_30);
          local_8 = 0xffffffff;
          *(undefined4 *)(param_1 + 0x28) = uVar6;
          if (0xf < local_1c) {
            operator_delete(local_30[0]);
          }
        }
      }
      else {
        do {
          if (*pcVar11 == '\0') goto LAB_0048d107;
          if (*pcVar11 != *pcVar5) goto LAB_0048d12a;
          pcVar5 = pcVar5 + 1;
          pcVar11 = pcVar11 + 1;
        } while (pcVar5 != pcVar1);
        if (*pcVar11 != '\0') goto LAB_0048d12a;
LAB_0048d107:
        if (*pcVar5 != '\0') goto LAB_0048d12a;
        uVar6 = FUN_00454c20();
        *(undefined4 *)(param_1 + 0x24) = uVar6;
      }
LAB_0048d248:
    }
  }
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_14 ^ (uint)&stack0xfffffffc);
  return;
}


---- raw disasm 0048d060 ----
0048d060  PUSH EBP
0048d061  MOV EBP,ESP
0048d063  PUSH -0x1
0048d065  PUSH 0x4fb028
0048d06a  MOV EAX,FS:[0x0]
0048d070  PUSH EAX
0048d071  SUB ESP,0x28
0048d074  MOV EAX,[0x00590580]
0048d079  XOR EAX,EBP
0048d07b  MOV dword ptr [EBP + -0x10],EAX
0048d07e  PUSH EBX
0048d07f  PUSH ESI
0048d080  PUSH EDI
0048d081  PUSH EAX
0048d082  LEA EAX,[EBP + -0xc]
0048d085  MOV FS:[0x0],EAX
0048d08b  MOV ESI,EDX
0048d08d  MOV EBX,ECX
0048d08f  MOV dword ptr [EBP + -0x30],EBX
0048d092  TEST ESI,ESI
0048d094  JNZ 0x0048d09d
0048d096  XOR AL,AL
0048d098  JMP 0x0048d255
0048d09d  MOV ECX,dword ptr [ESI + 0x4]
0048d0a0  TEST ECX,ECX
0048d0a2  JNZ 0x0048d0a9
0048d0a4  MOV ECX,0x5a1020
0048d0a9  MOV EAX,ECX
0048d0ab  LEA EDI,[EAX + 0x1]
0048d0ae  MOV EDI,EDI
0048d0b0  MOV DL,byte ptr [EAX]
0048d0b2  INC EAX
0048d0b3  TEST DL,DL
0048d0b5  JNZ 0x0048d0b0
0048d0b7  SUB EAX,EDI
0048d0b9  PUSH EAX
0048d0ba  PUSH ECX
0048d0bb  LEA ECX,[EBX + 0x4]
0048d0be  CALL 0x004029a0
0048d0c3  MOV EBX,dword ptr [ESI + 0x18]
0048d0c6  TEST EBX,EBX
0048d0c8  JZ 0x0048d253
0048d0ce  MOV EDI,dword ptr [EBX]
0048d0d0  MOV EAX,EDI
0048d0d2  TEST EDI,EDI
0048d0d4  JNZ 0x0048d0db
0048d0d6  MOV EAX,0x5a1020
0048d0db  MOV EDX,0x523168   ; "RequiredTargetState"
0048d0e0  TEST EDI,EDI
0048d0e2  JZ 0x0048d0e9
0048d0e4  MOV ECX,dword ptr [EBX + 0x8]
0048d0e7  JMP 0x0048d0eb
0048d0e9  XOR ECX,ECX
0048d0eb  LEA ESI,[ECX + EAX*0x1]
0048d0ee  CMP EAX,ESI
0048d0f0  JZ 0x0048d12a
0048d0f2  MOV CL,byte ptr [EDX]
0048d0f4  TEST CL,CL
0048d0f6  JZ 0x0048d107
0048d0f8  CMP CL,byte ptr [EAX]
0048d0fa  JNZ 0x0048d12a
0048d0fc  INC EAX
0048d0fd  INC EDX
0048d0fe  CMP EAX,ESI
0048d100  JNZ 0x0048d0f2
0048d102  CMP byte ptr [EDX],0x0
0048d105  JNZ 0x0048d12a
0048d107  CMP byte ptr [EAX],0x0
0048d10a  JNZ 0x0048d12a
0048d10c  MOV EAX,dword ptr [EBX + 0x4]
0048d10f  TEST EAX,EAX
0048d111  JNZ 0x0048d118
0048d113  MOV EAX,0x5a1020
0048d118  MOV ESI,EAX
0048d11a  CALL 0x00454c20
0048d11f  MOV ECX,dword ptr [EBP + -0x30]
0048d122  MOV dword ptr [ECX + 0x24],EAX
0048d125  JMP 0x0048d248
0048d12a  MOV EAX,EDI
0048d12c  TEST EDI,EDI
0048d12e  JNZ 0x0048d135
0048d130  MOV EAX,0x5a1020
0048d135  MOV EDX,0x52317c   ; "Cost"
0048d13a  TEST EDI,EDI
0048d13c  JZ 0x0048d143
0048d13e  MOV ECX,dword ptr [EBX + 0x8]
0048d141  JMP 0x0048d145
0048d143  XOR ECX,ECX
0048d145  LEA ESI,[ECX + EAX*0x1]
0048d148  CMP EAX,ESI
0048d14a  JZ 0x0048d19f
0048d14c  LEA ESP,[ESP]
0048d150  MOV CL,byte ptr [EDX]
0048d152  TEST CL,CL
0048d154  JZ 0x0048d165
0048d156  CMP CL,byte ptr [EAX]
0048d158  JNZ 0x0048d19f
0048d15a  INC EAX
0048d15b  INC EDX
0048d15c  CMP EAX,ESI
0048d15e  JNZ 0x0048d150
0048d160  CMP byte ptr [EDX],0x0
0048d163  JNZ 0x0048d19f
0048d165  CMP byte ptr [EAX],0x0
0048d168  JNZ 0x0048d19f
0048d16a  MOV ESI,dword ptr [0x0050e45c]
0048d170  CALL ESI
0048d172  MOV dword ptr [EAX],0x0
0048d178  MOV EAX,dword ptr [EBX + 0x4]
0048d17b  TEST EAX,EAX
0048d17d  JNZ 0x0048d184
0048d17f  MOV EAX,0x5a1020
0048d184  PUSH 0xa
0048d186  PUSH 0x0
0048d188  PUSH EAX
0048d189  CALL dword ptr [0x0050e458]
0048d18f  MOV ECX,dword ptr [EBP + -0x30]
0048d192  ADD ESP,0xc
0048d195  MOV dword ptr [ECX + 0x20],EAX
0048d198  CALL ESI
0048d19a  JMP 0x0048d248
0048d19f  MOV EDX,0x523184   ; "AttachProto"
0048d1a4  MOV EAX,EBX
0048d1a6  CALL 0x0041d090
0048d1ab  TEST AL,AL
0048d1ad  JZ 0x0048d211
0048d1af  MOV ECX,dword ptr [EBX + 0x4]
0048d1b2  XOR EDI,EDI
0048d1b4  CMP ECX,EDI
0048d1b6  JNZ 0x0048d1bd
0048d1b8  MOV ECX,0x5a1020
0048d1bd  MOV EAX,ECX
0048d1bf  MOV dword ptr [EBP + -0x18],0xf
0048d1c6  MOV dword ptr [EBP + -0x1c],EDI
0048d1c9  MOV byte ptr [EBP + -0x2c],0x0
0048d1cd  LEA ESI,[EAX + 0x1]
0048d1d0  MOV DL,byte ptr [EAX]
0048d1d2  INC EAX
0048d1d3  TEST DL,DL
0048d1d5  JNZ 0x0048d1d0
0048d1d7  SUB EAX,ESI
0048d1d9  PUSH EAX
0048d1da  PUSH ECX
0048d1db  LEA ECX,[EBP + -0x2c]
0048d1de  CALL 0x004029a0
0048d1e3  LEA EDX,[EBP + -0x2c]
0048d1e6  PUSH EDX
0048d1e7  MOV dword ptr [EBP + -0x4],EDI
0048d1ea  CALL 0x0043a9b0
0048d1ef  MOV ECX,dword ptr [EBP + -0x30]
0048d1f2  MOV dword ptr [EBP + -0x4],0xffffffff
0048d1f9  CMP dword ptr [EBP + -0x18],0x10
0048d1fd  MOV dword ptr [ECX + 0x28],EAX
0048d200  JC 0x0048d248
0048d202  MOV EDX,dword ptr [EBP + -0x2c]
0048d205  PUSH EDX
0048d206  CALL dword ptr [0x0050e4ac]
0048d20c  ADD ESP,0x4
0048d20f  JMP 0x0048d248
0048d211  MOV EDX,0x523190   ; "SwapWithAlly"
0048d216  MOV EAX,EBX
0048d218  CALL 0x0041d090
0048d21d  TEST AL,AL
0048d21f  JZ 0x0048d22a
0048d221  MOV EAX,dword ptr [EBP + -0x30]
0048d224  MOV byte ptr [EAX + 0x2c],0x1
0048d228  JMP 0x0048d248
0048d22a  MOV EDX,0x5231a0   ; "RangeModifier"
0048d22f  MOV EAX,EBX
0048d231  CALL 0x0041d090
0048d236  TEST AL,AL
0048d238  JZ 0x0048d248
0048d23a  MOV ECX,dword ptr [EBP + -0x30]
0048d23d  ADD ECX,0x30
0048d240  PUSH ECX
0048d241  MOV ESI,EBX
0048d243  CALL 0x0041d130
0048d248  MOV EBX,dword ptr [EBX + 0x2c]
0048d24b  TEST EBX,EBX
0048d24d  JNZ 0x0048d0ce
0048d253  MOV AL,0x1
0048d255  MOV ECX,dword ptr [EBP + -0xc]
0048d258  MOV dword ptr FS:[0x0],ECX
0048d25f  POP ECX
0048d260  POP EDI
0048d261  POP ESI
0048d262  POP EBX
0048d263  MOV ECX,dword ptr [EBP + -0x10]
0048d266  XOR ECX,EBP
0048d268  CALL 0x004e9548
0048d26d  MOV ESP,EBP
0048d26f  POP EBP
0048d270  RET

######## 2. Tag-string xrefs ########
=== "AllyAbility" @0051f4c8 ===
  from 00451868  004517a0 FUN_004517a0 size=245
  from 0048fb8b  0048f220 FUN_0048f220 size=6461
=== "SwapWithAlly" @00523190 ===
  from 0048d211  0048d060 FUN_0048d060 size=529
=== "RangeModifier" @005231a0 ===
  from 0048d22a  0048d060 FUN_0048d060 size=529
=== "RequiredTargetState" @00523168 ===
  from 0048d0f2  0048d060 FUN_0048d060 size=529
  from 0048d0db  0048d060 FUN_0048d060 size=529
=== "Cost" @0052317c ===
  from 0048d150  0048d060 FUN_0048d060 size=529
  from 0048d135  0048d060 FUN_0048d060 size=529
=== "CantTeleportWith" @005239a4 ===
  from 0049023e  0048f220 FUN_0048f220 size=6461
=== "Swap" @0051f4d4 ===
  from 0045187e  004517a0 FUN_004517a0 size=245

######## 3. Instructions touching +0x200 or +0x199 ########
=== 0042af30 FUN_0042af30 size=2965 ===
  0042b440  TEST byte ptr [EAX + 0x199],0x4
=== 0042bb40 FUN_0042bb40 size=5889 ===
  0042c1eb  TEST byte ptr [EAX + 0x199],0x4
  0042c469  TEST byte ptr [EAX + 0x199],0x80
  0042c5ef  TEST byte ptr [EAX + 0x199],0x4
  0042c61c  TEST byte ptr [EAX + 0x199],0x10
  0042c8d6  TEST byte ptr [EAX + 0x199],0x4
  0042c91b  MOV AL,byte ptr [EAX + 0x199]
=== 0042d720 FUN_0042d720 size=15414 ===
  0042dfb0  TEST byte ptr [EAX + 0x199],0x4
  0042e525  TEST byte ptr [EAX + 0x199],0x8
  0042f227  TEST byte ptr [EAX + 0x199],0x4
  00430756  TEST byte ptr [EAX + 0x199],0x4
  00430ae7  MOV ECX,dword ptr [EAX + 0x200]
=== 00434d60 FUN_00434d60 size=392 ===
  00434dff  TEST byte ptr [EAX + 0x199],0x10
=== 00435070 FUN_00435070 size=169 ===
  004350e8  TEST byte ptr [EAX + 0x199],0x4
=== 004353a0 FUN_004353a0 size=644 ===
  00435568  TEST byte ptr [EAX + 0x199],0x4
=== 0043e260 FUN_0043e260 size=3133 ===
  0043e914  MOV EAX,dword ptr [ECX + 0x200]
  0043ea2f  TEST byte ptr [EAX + 0x199],0x4
  0043ee1d  TEST byte ptr [EAX + 0x199],0x4
=== 0043f000 FUN_0043f000 size=525 ===
  0043f178  TEST byte ptr [EAX + 0x199],0x4
=== 0043f210 FUN_0043f210 size=504 ===
  0043f239  MOV EDX,dword ptr [EAX + 0x200]
=== 0043f420 FUN_0043f420 size=99 ===
  0043f448  TEST byte ptr [EAX + 0x199],0x4
=== 0043f490 FUN_0043f490 size=108 ===
  0043f4c0  TEST byte ptr [EAX + 0x199],0x4
=== 0043fae0 FUN_0043fae0 size=454 ===
  0043fc5f  TEST byte ptr [ECX + 0x199],AL
  0043fc67  TEST byte ptr [ESI + 0x199],AL
=== 00440010 FUN_00440010 size=364 ===
  00440159  TEST byte ptr [ECX + 0x199],AL
  00440161  TEST byte ptr [ESI + 0x199],AL
=== 00440d90 FUN_00440d90 size=81 ===
  00440dbe  TEST byte ptr [EAX + 0x199],0x4
=== 00444aa0 FUN_00444aa0 size=1572 ===
  00444b97  TEST byte ptr [EAX + 0x199],0x8
  00444c2e  TEST byte ptr [EAX + 0x199],0x4
  00444c96  TEST byte ptr [EDI + 0x199],0x40
=== 00445570 FUN_00445570 size=151 ===
  00445580  MOV EDI,dword ptr [EAX + 0x200]
  004455d7  TEST byte ptr [EAX + 0x199],0x1
=== 00445610 FUN_00445610 size=709 ===
  004456ac  TEST byte ptr [EAX + 0x199],0x4
  004456f8  TEST byte ptr [EAX + 0x199],0x40
=== 004460d0 FUN_004460d0 size=6830 ===
  00446608  TEST byte ptr [EAX + 0x199],0x4
  00447353  TEST byte ptr [EAX + 0x199],0x4
  0044744f  TEST byte ptr [EAX + 0x199],0x10
  004476ae  TEST byte ptr [EAX + 0x199],0x8
=== 004486a0 FUN_004486a0 size=454 ===
  00448717  MOV EAX,dword ptr [EAX + 0x200]
  00448796  TEST byte ptr [EAX + 0x199],0x1
=== 0044b7d0 FUN_0044b7d0 size=254 ===
  0044b818  TEST byte ptr [EAX + 0x199],0x2
=== 0044d140 FUN_0044d140 size=1159 ===
  0044d197  TEST byte ptr [EAX + 0x199],0x4
=== 0044f810 FUN_0044f810 size=1257 ===
  0044fbc9  TEST byte ptr [EAX + 0x199],0x10
=== 004587a0 FUN_004587a0 size=1494 ===
  004588d2  TEST byte ptr [EAX + 0x199],0x4
=== 00458f10 FUN_00458f10 size=412 ===
  00458fe9  TEST byte ptr [EAX + 0x199],0x4
=== 004751d0 FUN_004751d0 size=108 ===
  00475211  MOV dword ptr [ECX + 0x200],EDX
=== 00475f10 FUN_00475f10 size=3513 ===
  004761bc  MOV dword ptr [ESI + 0x200],EAX
  00476ac1  MOV dword ptr [ESI + 0x200],EAX
  00476c58  MOV dword ptr [ESI + 0x200],EDX
=== 00479810 FUN_00479810 size=607 ===
  004798e8  MOV dword ptr [ESI + 0x200],EBX
=== 00479aa0 FUN_00479aa0 size=1833 ===
  00479f65  MOV ECX,dword ptr [ESI + 0x200]
=== 0047a1d0 FUN_0047a1d0 size=8643 ===
  0047b86e  MOV dword ptr [EBX + 0x200],EAX
  0047b876  MOV EDX,dword ptr [EBX + 0x200]
=== 00482260 FUN_00482260 size=2235 ===
  004829e6  TEST byte ptr [EAX + 0x199],0x4
=== 0048e7f0 FUN_0048e7f0 size=1236 ===
  0048eba5  MOV dword ptr [ESI + 0x200],EBX
=== 0048ed00 FUN_0048ed00 size=1143 ===
  0048ed6a  MOV ECX,dword ptr [ESI + 0x200]
  0048ed7c  MOV dword ptr [ESI + 0x200],EBX
=== 0048f220 FUN_0048f220 size=6461 ===
  0048fbd9  MOV dword ptr [EBX + 0x200],EAX
  0048fbec  MOV ECX,dword ptr [EBX + 0x200]
  0048fbfe  MOV dword ptr [EBX + 0x200],0x0
  0049024e  AND byte ptr [EBX + 0x199],0xfe
  0049026a  AND byte ptr [EBX + 0x199],0xfd
  00490286  OR byte ptr [EBX + 0x199],0x4
  004902a2  OR byte ptr [EBX + 0x199],0x8
  004902be  OR byte ptr [EBX + 0x199],0x10
  004902da  OR byte ptr [EBX + 0x199],0x20
  00490324  OR byte ptr [EBX + 0x199],0x40
  00490340  OR byte ptr [EBX + 0x199],0x80
=== 004b3270 FUN_004b3270 size=1590 ===
  004b341b  MOV dword ptr [ESP + 0x200],0xf
  004b3469  CMP dword ptr [ESP + 0x200],EDI
=== 004bdac0 FUN_004bdac0 size=188 ===
  004bdb1b  MOV dword ptr [EBX + ESI*0x8 + 0x200],ECX
  004bdb31  LEA ECX,[EBX + 0x200]
=== 004be080 FUN_004be080 size=147 ===
  004be0a4  LEA EDX,[ECX + 0x200]
=== 004be120 FUN_004be120 size=138 ===
  004be144  LEA EDX,[ECX + 0x200]
=== 004be1b0 FUN_004be1b0 size=2255 ===
  004be5dc  LEA EDX,[ESP + 0x200]

######## 4. Decompiled candidates ########
================= 004517a0 FUN_004517a0 size=245 =================

int FUN_004517a0(void)

{
  int iVar1;
  char *unaff_ESI;
  
  iVar1 = _stricmp(unaff_ESI,"Return");
  if (iVar1 == 0) {
    return 0;
  }
  iVar1 = _stricmp(unaff_ESI,"Place");
  if (iVar1 == 0) {
    return 1;
  }
  iVar1 = _stricmp(unaff_ESI,"Deploy");
  if (iVar1 == 0) {
    return 2;
  }
  iVar1 = _stricmp(unaff_ESI,"Move");
  if (iVar1 == 0) {
    return 3;
  }
  iVar1 = _stricmp(unaff_ESI,"Attack");
  if (iVar1 == 0) {
    return 4;
  }
  iVar1 = _stricmp(unaff_ESI,"Heal");
  if (iVar1 == 0) {
    return 5;
  }
  iVar1 = _stricmp(unaff_ESI,"Equip");
  if (iVar1 == 0) {
    return 6;
  }
  iVar1 = _stricmp(unaff_ESI,"UseItem");
  if (iVar1 == 0) {
    return 7;
  }
  iVar1 = _stricmp(unaff_ESI,"CastPower");
  if (iVar1 == 0) {
    return 8;
  }
  iVar1 = _stricmp(unaff_ESI,"AllyAbility");
  if (iVar1 == 0) {
    return 9;
  }
  iVar1 = _stricmp(unaff_ESI,"Swap");
  return (-(uint)(iVar1 != 0) & 0xfffffff5) + 10;
}



