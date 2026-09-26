================= 00453320 FUN_00453320 size=479 =================

int __thiscall
FUN_00453320(int *param_1,uint *param_2,int *param_3,int param_4,char param_5,int *param_6,
            int *param_7)

{
  void *_Dst;
  int *piVar1;
  int *piVar2;
  int iVar3;
  uint uVar4;
  uint uVar5;
  uint uVar6;
  uint uVar7;
  int aiStack_1c [2];
  int *local_14;
  int local_10;
  int local_c;
  
  if (param_4 < 0) {
    return 0;
  }
  _Dst = (void *)*param_2;
  local_14 = param_1;
  if (_Dst != (void *)param_2[1]) {
    memmove(_Dst,(void *)param_2[1],0);
    param_2[1] = (uint)_Dst;
  }
  uVar5 = param_6[1] - param_4;
  if ((int)uVar5 <= param_7[1] + param_4) {
    do {
      uVar7 = *param_6 - param_4;
      if ((int)uVar7 <= *param_7 + param_4) {
        do {
          if ((param_5 == '\0') ||
             ((int)(((uVar7 ^ (int)uVar7 >> 0x1f) - ((int)uVar7 >> 0x1f)) +
                   ((uVar5 ^ (int)uVar5 >> 0x1f) - ((int)uVar5 >> 0x1f))) <= param_4)) {
            local_10 = *param_3 + uVar7;
            local_c = param_3[1] + uVar5;
            aiStack_1c[1] = uVar7;
            iVar3 = (**(code **)(*local_14 + 0x54))(&local_10);
            aiStack_1c[0] = iVar3;
            if (-1 < iVar3) {
              piVar1 = (int *)param_2[1];
              if ((aiStack_1c < piVar1) && (piVar2 = (int *)*param_2, piVar2 <= aiStack_1c)) {
                if (piVar1 == (int *)param_2[2]) {
                  uVar4 = (int)piVar1 - (int)piVar2 >> 2;
                  if (0x3ffffffe < uVar4) {
LAB_004534f4:
                    /* WARNING: Subroutine does not return */
                    std::_Xlength_error("vector<T> too long");
                  }
                  uVar4 = uVar4 + 1;
                  uVar6 = (int)param_2[2] - (int)piVar2 >> 2;
                  if (uVar6 < uVar4) {
                    if (0x3fffffff - (uVar6 >> 1) < uVar6) {
                      uVar6 = 0;
                    }
                    else {
                      uVar6 = uVar6 + (uVar6 >> 1);
                    }
                    if (uVar6 < uVar4) {
                      uVar6 = uVar4;
                    }
                    FUN_00403590(uVar6);
                    uVar7 = aiStack_1c[1];
                  }
                }
                if ((undefined4 *)param_2[1] != (undefined4 *)0x0) {
                  *(undefined4 *)param_2[1] =
                       *(undefined4 *)(*param_2 + ((int)aiStack_1c - (int)piVar2 >> 2) * 4);
                }
              }
              else {
                if (piVar1 == (int *)param_2[2]) {
                  uVar4 = (int)((int)piVar1 - *param_2) >> 2;
                  if (0x3ffffffe < uVar4) goto LAB_004534f4;
                  uVar4 = uVar4 + 1;
                  uVar6 = (int)((int)param_2[2] - *param_2) >> 2;
                  if (uVar6 < uVar4) {
                    if (0x3fffffff - (uVar6 >> 1) < uVar6) {
                      uVar6 = 0;
                    }
                    else {
                      uVar6 = uVar6 + (uVar6 >> 1);
                    }
                    if (uVar6 < uVar4) {
                      uVar6 = uVar4;
                    }
                    FUN_00403590(uVar6);
                    uVar7 = aiStack_1c[1];
                  }
                }
                if ((int *)param_2[1] != (int *)0x0) {
                  *(int *)param_2[1] = iVar3;
                }
              }
              param_2[1] = param_2[1] + 4;
            }
          }
          uVar7 = uVar7 + 1;
        } while ((int)uVar7 <= *param_7 + param_4);
      }
      uVar5 = uVar5 + 1;
    } while ((int)uVar5 <= param_7[1] + param_4);
  }
  return (int)(param_2[1] - *param_2) >> 2;
}


---- raw disasm ----
00453320  PUSH EBP
00453321  MOV EBP,ESP
00453323  AND ESP,0xfffffff8
00453326  SUB ESP,0x1c
00453329  MOV EAX,dword ptr [EBP + 0x10]
0045332c  PUSH EBX
0045332d  PUSH ESI
0045332e  PUSH EDI
0045332f  MOV dword ptr [ESP + 0x1c],ECX
00453333  TEST EAX,EAX
00453335  JNS 0x00453342
00453337  XOR EAX,EAX
00453339  POP EDI
0045333a  POP ESI
0045333b  POP EBX
0045333c  MOV ESP,EBP
0045333e  POP EBP
0045333f  RET 0x18
00453342  MOV ESI,dword ptr [EBP + 0x8]
00453345  MOV ECX,dword ptr [ESI + 0x4]
00453348  MOV EDI,dword ptr [ESI]
0045334a  CMP EDI,ECX
0045334c  JZ 0x00453370
0045334e  MOV EAX,ECX
00453350  SUB EAX,ECX
00453352  SAR EAX,0x2
00453355  LEA EBX,[EAX*0x4 + 0x0]
0045335c  PUSH EBX
0045335d  PUSH ECX
0045335e  PUSH EDI
0045335f  CALL dword ptr [0x0050e498]
00453365  MOV EAX,dword ptr [EBP + 0x10]
00453368  ADD ESP,0xc
0045336b  ADD EBX,EDI
0045336d  MOV dword ptr [ESI + 0x4],EBX
00453370  MOV ECX,dword ptr [EBP + 0x18]
00453373  MOV EDX,dword ptr [EBP + 0x1c]
00453376  MOV ECX,dword ptr [ECX + 0x4]
00453379  MOV EDI,dword ptr [EDX + 0x4]
0045337c  SUB ECX,EAX
0045337e  ADD EDI,EAX
00453380  MOV dword ptr [ESP + 0x10],ECX
00453384  CMP ECX,EDI
00453386  JG 0x004534e3
0045338c  MOV EDI,dword ptr [EBP + 0x18]
0045338f  MOV EBX,dword ptr [EDI]
00453391  MOV EDI,dword ptr [EDX]
00453393  SUB EBX,EAX
00453395  ADD EDI,EAX
00453397  MOV dword ptr [ESP + 0x18],EBX
0045339b  CMP EBX,EDI
0045339d  JG 0x004534d1
004533a3  CMP byte ptr [EBP + 0x14],0x0
004533a7  JZ 0x004533c4
004533a9  MOV EAX,EBX
004533ab  CDQ
004533ac  MOV EDI,EAX
004533ae  XOR EDI,EDX
004533b0  SUB EDI,EDX
004533b2  MOV EAX,ECX
004533b4  CDQ
004533b5  XOR EAX,EDX
004533b7  SUB EAX,EDX
004533b9  ADD EDI,EAX
004533bb  CMP EDI,dword ptr [EBP + 0x10]
004533be  JG 0x004534b9
004533c4  MOV EAX,dword ptr [EBP + 0xc]
004533c7  MOV EDX,dword ptr [EAX]
004533c9  MOV EAX,dword ptr [EAX + 0x4]
004533cc  ADD EDX,EBX
004533ce  ADD EAX,ECX
004533d0  MOV ECX,dword ptr [ESP + 0x1c]
004533d4  MOV dword ptr [ESP + 0x20],EDX
004533d8  MOV EDX,dword ptr [ECX]
004533da  MOV EDX,dword ptr [EDX + 0x54]
004533dd  MOV dword ptr [ESP + 0x24],EAX
004533e1  LEA EAX,[ESP + 0x20]
004533e5  PUSH EAX
004533e6  CALL EDX
004533e8  MOV EDI,EAX
004533ea  MOV dword ptr [ESP + 0x14],EDI
004533ee  TEST EDI,EDI
004533f0  JS 0x004534b5
004533f6  MOV EAX,dword ptr [ESI + 0x4]
004533f9  LEA ECX,[ESP + 0x14]
004533fd  CMP ECX,EAX
004533ff  JNC 0x00453464
00453401  MOV EDX,dword ptr [ESI]
00453403  CMP EDX,ECX
00453405  JA 0x00453464
00453407  MOV EDI,ECX
00453409  MOV ECX,dword ptr [ESI + 0x8]
0045340c  SUB EDI,EDX
0045340e  SAR EDI,0x2
00453411  CMP EAX,ECX
00453413  JNZ 0x00453454
00453415  SUB EAX,EDX
00453417  SAR EAX,0x2
0045341a  CMP EAX,0x3ffffffe
0045341f  JA 0x004534f4
00453425  SUB ECX,EDX
00453427  INC EAX
00453428  SAR ECX,0x2
0045342b  CMP EAX,ECX
0045342d  JBE 0x00453454
0045342f  MOV EDX,ECX
00453431  SHR EDX,0x1
00453433  MOV EBX,0x3fffffff
00453438  SUB EBX,EDX
0045343a  CMP EBX,ECX
0045343c  JNC 0x00453442
0045343e  XOR ECX,ECX
00453440  JMP 0x00453444
00453442  ADD ECX,EDX
00453444  CMP ECX,EAX
00453446  JNC 0x0045344a
00453448  MOV ECX,EAX
0045344a  PUSH ECX
0045344b  CALL 0x00403590
00453450  MOV EBX,dword ptr [ESP + 0x18]
00453454  MOV EAX,dword ptr [ESI + 0x4]
00453457  TEST EAX,EAX
00453459  JZ 0x004534b1
0045345b  MOV EDX,dword ptr [ESI]
0045345d  MOV ECX,dword ptr [EDX + EDI*0x4]
00453460  MOV dword ptr [EAX],ECX
00453462  JMP 0x004534b1
00453464  MOV ECX,dword ptr [ESI + 0x8]
00453467  CMP EAX,ECX
00453469  JNZ 0x004534a8
0045346b  MOV EDX,dword ptr [ESI]
0045346d  SUB EAX,EDX
0045346f  SAR EAX,0x2
00453472  CMP EAX,0x3ffffffe
00453477  JA 0x004534f4
00453479  SUB ECX,EDX
0045347b  INC EAX
0045347c  SAR ECX,0x2
0045347f  CMP EAX,ECX
00453481  JBE 0x004534a8
00453483  MOV EDX,ECX
00453485  SHR EDX,0x1
00453487  MOV EBX,0x3fffffff
0045348c  SUB EBX,EDX
0045348e  CMP EBX,ECX
00453490  JNC 0x00453496
00453492  XOR ECX,ECX
00453494  JMP 0x00453498
00453496  ADD ECX,EDX
00453498  CMP ECX,EAX
0045349a  JNC 0x0045349e
0045349c  MOV ECX,EAX
0045349e  PUSH ECX
0045349f  CALL 0x00403590
004534a4  MOV EBX,dword ptr [ESP + 0x18]
004534a8  MOV EAX,dword ptr [ESI + 0x4]
004534ab  TEST EAX,EAX
004534ad  JZ 0x004534b1
004534af  MOV dword ptr [EAX],EDI
004534b1  ADD dword ptr [ESI + 0x4],0x4
004534b5  MOV ECX,dword ptr [ESP + 0x10]
004534b9  MOV EDX,dword ptr [EBP + 0x1c]
004534bc  MOV EAX,dword ptr [EDX]
004534be  ADD EAX,dword ptr [EBP + 0x10]
004534c1  INC EBX
004534c2  MOV dword ptr [ESP + 0x18],EBX
004534c6  CMP EBX,EAX
004534c8  JLE 0x004533a3
004534ce  MOV EAX,dword ptr [EBP + 0x10]
004534d1  MOV EDI,dword ptr [EDX + 0x4]
004534d4  INC ECX
004534d5  ADD EDI,EAX
004534d7  MOV dword ptr [ESP + 0x10],ECX
004534db  CMP ECX,EDI
004534dd  JLE 0x0045338c
004534e3  MOV EAX,dword ptr [ESI + 0x4]
004534e6  SUB EAX,dword ptr [ESI]
004534e8  POP EDI
004534e9  POP ESI
004534ea  SAR EAX,0x2
004534ed  POP EBX
004534ee  MOV ESP,EBP
004534f0  POP EBP
004534f1  RET 0x18
004534f4  PUSH 0x51aa64   ; "vector<T> too long"
004534f9  CALL dword ptr [0x0050e32c]

================= 00453200 FUN_00453200 size=106 =================

void __thiscall FUN_00453200(int *param_1,int *param_2)

{
  int iVar1;
  int iVar2;
  char cVar3;
  
  cVar3 = (**(code **)(*param_1 + 0xc0))(0);
  if (cVar3 != '\0') {
    (**(code **)(*param_1 + 0x58))(param_2[1]);
    return;
  }
  iVar1 = *param_2;
  if ((((-1 < iVar1) && (iVar2 = param_2[1], -1 < iVar2)) && (iVar1 < param_1[10])) &&
     (iVar2 < param_1[0xb])) {
    (**(code **)(*param_1 + 0x58))(param_1[10] * iVar2 + iVar1);
    return;
  }
  (**(code **)(*param_1 + 0x58))(0xffffffff);
  return;
}


---- raw disasm ----
00453200  PUSH EBP
00453201  MOV EBP,ESP
00453203  PUSH ESI
00453204  MOV ESI,ECX
00453206  MOV EAX,dword ptr [ESI]
00453208  MOV EDX,dword ptr [EAX + 0xc0]
0045320e  PUSH 0x0
00453210  CALL EDX
00453212  TEST AL,AL
00453214  MOV EAX,dword ptr [EBP + 0x8]
00453217  JZ 0x0045322b
00453219  MOV EAX,dword ptr [EAX + 0x4]
0045321c  MOV EDX,dword ptr [ESI]
0045321e  PUSH EAX
0045321f  MOV EAX,dword ptr [EDX + 0x58]
00453222  MOV ECX,ESI
00453224  CALL EAX
00453226  POP ESI
00453227  POP EBP
00453228  RET 0x4
0045322b  MOV EDX,dword ptr [EAX]
0045322d  TEST EDX,EDX
0045322f  JS 0x00453258
00453231  MOV ECX,dword ptr [EAX + 0x4]
00453234  TEST ECX,ECX
00453236  JS 0x00453258
00453238  MOV EAX,dword ptr [ESI + 0x28]
0045323b  CMP EDX,EAX
0045323d  JGE 0x00453258
0045323f  CMP ECX,dword ptr [ESI + 0x2c]
00453242  JGE 0x00453258
00453244  IMUL EAX,ECX
00453247  ADD EAX,EDX
00453249  MOV EDX,dword ptr [ESI]
0045324b  PUSH EAX
0045324c  MOV EAX,dword ptr [EDX + 0x58]
0045324f  MOV ECX,ESI
00453251  CALL EAX
00453253  POP ESI
00453254  POP EBP
00453255  RET 0x4
00453258  MOV EDX,dword ptr [ESI]
0045325a  OR EAX,0xffffffff
0045325d  PUSH EAX
0045325e  MOV EAX,dword ptr [EDX + 0x58]
00453261  MOV ECX,ESI
00453263  CALL EAX
00453265  POP ESI
00453266  POP EBP
00453267  RET 0x4

================= 0044bb70 FUN_0044bb70 size=360 =================

uint FUN_0044bb70(int param_1,int param_2)

{
  char cVar1;
  undefined4 *puVar2;
  uint uVar3;
  int iVar4;
  undefined4 *puVar5;
  undefined4 **ppuVar6;
  int *piVar7;
  undefined4 *puVar8;
  uint uVar9;
  int iVar10;
  int iVar11;
  undefined4 *local_14;
  undefined4 *local_10;
  undefined4 *local_c;
  int local_8;
  
  iVar10 = 0;
  local_8 = 0;
  uVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
  if (0 < (int)uVar3) {
    do {
      iVar4 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(iVar10);
      iVar11 = DAT_0059f35c;
      if (iVar4 != 0) {
        puVar2 = *(undefined4 **)(iVar4 + 0x28);
        cVar1 = *(char *)((int)DAT_0059f370[1] + 0x15);
        puVar5 = (undefined4 *)DAT_0059f370[1];
        local_c = DAT_0059f370;
        while (puVar8 = puVar5, cVar1 == '\0') {
          if ((int)puVar8[3] < (int)puVar2) {
            puVar5 = (undefined4 *)puVar8[2];
            puVar8 = local_c;
          }
          else {
            puVar5 = (undefined4 *)*puVar8;
          }
          cVar1 = *(char *)((int)puVar5 + 0x15);
          local_c = puVar8;
        }
        if ((local_c == DAT_0059f370) || ((int)puVar2 < (int)local_c[3])) {
          local_10 = DAT_0059f370;
          ppuVar6 = &local_10;
        }
        else {
          ppuVar6 = &local_c;
        }
        if (*ppuVar6 == DAT_0059f370) {
          if (((int)puVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= (int)puVar2))
          goto LAB_0044bca9;
          iVar4 = *(int *)(DAT_0059f35c + (int)puVar2 * 4);
        }
        else {
          iVar4 = *(int *)(DAT_0059f35c + (*ppuVar6)[4] * 4);
        }
        if (iVar4 != 0) {
          local_c = puVar2;
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if (((int)puVar2 < 0) || (DAT_0059f360 - iVar11 >> 2 <= (int)puVar2)) {
              iVar11 = 0;
            }
            else {
              iVar11 = *(int *)(iVar11 + (int)puVar2 * 4);
            }
          }
          else {
            iVar11 = *(int *)(iVar11 + local_14[4] * 4);
          }
          iVar10 = local_8;
          if (*(int *)(iVar11 + 0x1fc) != 0) {
            iVar10 = FUN_0043a940(puVar2);
            iVar11 = *(int *)(iVar10 + 0x1fc);
            uVar9 = 0;
            uVar3 = *(int *)(iVar11 + 0xc) - *(int *)(iVar11 + 8) >> 2;
            iVar10 = local_8;
            if (uVar3 != 0) {
              piVar7 = *(int **)(iVar11 + 8);
              do {
                if ((*piVar7 != 0) && (*(int *)(*piVar7 + 4) == param_2)) {
                  return CONCAT31((int3)((uint)piVar7 >> 8),1);
                }
                uVar9 = uVar9 + 1;
                piVar7 = piVar7 + 1;
              } while (uVar9 < uVar3);
            }
          }
        }
      }
LAB_0044bca9:
      iVar10 = iVar10 + 1;
      local_8 = iVar10;
      uVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    } while (iVar10 < (int)uVar3);
  }
  return uVar3 & 0xffffff00;
}


---- raw disasm ----
0044bb70  PUSH EBP
0044bb71  MOV EBP,ESP
0044bb73  SUB ESP,0x10
0044bb76  PUSH EBX
0044bb77  PUSH ESI
0044bb78  MOV ESI,dword ptr [EBP + 0x8]
0044bb7b  MOV ECX,dword ptr [ESI + 0x50]
0044bb7e  MOV EAX,dword ptr [ECX]
0044bb80  MOV EDX,dword ptr [EAX + 0x48]
0044bb83  XOR EBX,EBX
0044bb85  PUSH EDI
0044bb86  MOV dword ptr [EBP + -0x4],EBX
0044bb89  CALL EDX
0044bb8b  TEST EAX,EAX
0044bb8d  JLE 0x0044bcc2
0044bb93  MOV ECX,dword ptr [ESI + 0x50]
0044bb96  MOV EAX,dword ptr [ECX]
0044bb98  MOV EDX,dword ptr [EAX + 0x4c]
0044bb9b  PUSH EBX
0044bb9c  CALL EDX
0044bb9e  TEST EAX,EAX
0044bba0  JZ 0x0044bca9
0044bba6  MOV EDX,dword ptr [0x0059f370]
0044bbac  MOV EDI,dword ptr [EAX + 0x28]
0044bbaf  MOV EAX,dword ptr [EDX + 0x4]
0044bbb2  CMP byte ptr [EAX + 0x15],0x0
0044bbb6  MOV ECX,EDX
0044bbb8  JNZ 0x0044bbd4
0044bbba  LEA EBX,[EBX]
0044bbc0  CMP dword ptr [EAX + 0xc],EDI
0044bbc3  JGE 0x0044bbca
0044bbc5  MOV EAX,dword ptr [EAX + 0x8]
0044bbc8  JMP 0x0044bbce
0044bbca  MOV ECX,EAX
0044bbcc  MOV EAX,dword ptr [EAX]
0044bbce  CMP byte ptr [EAX + 0x15],0x0
0044bbd2  JZ 0x0044bbc0
0044bbd4  MOV dword ptr [EBP + -0x8],ECX
0044bbd7  CMP ECX,EDX
0044bbd9  JZ 0x0044bbe5
0044bbdb  CMP EDI,dword ptr [ECX + 0xc]
0044bbde  JL 0x0044bbe5
0044bbe0  LEA EAX,[EBP + -0x8]
0044bbe3  JMP 0x0044bbeb
0044bbe5  MOV dword ptr [EBP + -0xc],EDX
0044bbe8  LEA EAX,[EBP + -0xc]
0044bbeb  MOV EAX,dword ptr [EAX]
0044bbed  CMP EAX,EDX
0044bbef  JNZ 0x0044bc16
0044bbf1  TEST EDI,EDI
0044bbf3  JS 0x0044bca9
0044bbf9  MOV EAX,[0x0059f360]
0044bbfe  MOV ESI,dword ptr [0x0059f35c]
0044bc04  SUB EAX,ESI
0044bc06  SAR EAX,0x2
0044bc09  CMP EDI,EAX
0044bc0b  JGE 0x0044bca9
0044bc11  MOV EAX,dword ptr [ESI + EDI*0x4]
0044bc14  JMP 0x0044bc22
0044bc16  MOV ECX,dword ptr [EAX + 0x10]
0044bc19  MOV ESI,dword ptr [0x0059f35c]
0044bc1f  MOV EAX,dword ptr [ESI + ECX*0x4]
0044bc22  TEST EAX,EAX
0044bc24  JZ 0x0044bca9
0044bc2a  LEA EBX,[EBP + -0x8]
0044bc2d  LEA EAX,[EBP + -0x10]
0044bc30  MOV ECX,0x59f36c
0044bc35  MOV dword ptr [EBP + -0x8],EDI
0044bc38  CALL 0x0043ab00
0044bc3d  MOV EAX,dword ptr [EBP + -0x10]
0044bc40  CMP EAX,dword ptr [0x0059f370]
0044bc46  JNZ 0x0044bc63
0044bc48  TEST EDI,EDI
0044bc4a  JS 0x0044bc5f
0044bc4c  MOV EAX,[0x0059f360]
0044bc51  SUB EAX,ESI
0044bc53  SAR EAX,0x2
0044bc56  CMP EDI,EAX
0044bc58  JGE 0x0044bc5f
0044bc5a  MOV ESI,dword ptr [ESI + EDI*0x4]
0044bc5d  JMP 0x0044bc69
0044bc5f  XOR ESI,ESI
0044bc61  JMP 0x0044bc69
0044bc63  MOV EDX,dword ptr [EAX + 0x10]
0044bc66  MOV ESI,dword ptr [ESI + EDX*0x4]
0044bc69  CMP dword ptr [ESI + 0x1fc],0x0
0044bc70  JZ 0x0044bca6
0044bc72  PUSH EDI
0044bc73  CALL 0x0043a940
0044bc78  MOV EAX,dword ptr [EAX + 0x1fc]
0044bc7e  MOV ECX,dword ptr [EAX + 0xc]
0044bc81  SUB ECX,dword ptr [EAX + 0x8]
0044bc84  XOR EDX,EDX
0044bc86  SAR ECX,0x2
0044bc89  TEST ECX,ECX
0044bc8b  JZ 0x0044bca6
0044bc8d  MOV EAX,dword ptr [EAX + 0x8]
0044bc90  MOV ESI,dword ptr [EAX]
0044bc92  TEST ESI,ESI
0044bc94  JZ 0x0044bc9e
0044bc96  MOV EDI,dword ptr [EBP + 0xc]
0044bc99  CMP dword ptr [ESI + 0x4],EDI
0044bc9c  JZ 0x0044bccd
0044bc9e  INC EDX
0044bc9f  ADD EAX,0x4
0044bca2  CMP EDX,ECX
0044bca4  JC 0x0044bc90
0044bca6  MOV EBX,dword ptr [EBP + -0x4]
0044bca9  MOV ESI,dword ptr [EBP + 0x8]
0044bcac  MOV ECX,dword ptr [ESI + 0x50]
0044bcaf  MOV EAX,dword ptr [ECX]
0044bcb1  MOV EDX,dword ptr [EAX + 0x48]
0044bcb4  INC EBX
0044bcb5  MOV dword ptr [EBP + -0x4],EBX
0044bcb8  CALL EDX
0044bcba  CMP EBX,EAX
0044bcbc  JL 0x0044bb93
0044bcc2  POP EDI
0044bcc3  POP ESI
0044bcc4  XOR AL,AL
0044bcc6  POP EBX
0044bcc7  MOV ESP,EBP
0044bcc9  POP EBP
0044bcca  RET 0x8
0044bccd  POP EDI
0044bcce  POP ESI
0044bccf  MOV AL,0x1
0044bcd1  POP EBX
0044bcd2  MOV ESP,EBP
0044bcd4  POP EBP
0044bcd5  RET 0x8

================= 0044e840 FUN_0044e840 size=75 =================

undefined4 __fastcall FUN_0044e840(int param_1,int param_2)

{
  undefined4 uVar1;
  int iVar2;
  
  iVar2 = *(int *)(param_2 + 0x20);
  if (((-1 < param_1) && (param_1 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2)) &&
     (iVar2 = *(int *)(*(int *)(iVar2 + 0x40) + param_1 * 4), iVar2 != 0)) {
    if (*(int *)(param_2 + 0x2c) != *(int *)(iVar2 + 0x2c)) {
      return 1;
    }
    uVar1 = *(undefined4 *)(iVar2 + 0x28);
    iVar2 = FUN_0043a940(uVar1);
    if ((iVar2 != 0) && (iVar2 = FUN_0043a940(uVar1), (*(byte *)(iVar2 + 0x19d) & 0x80) != 0)) {
      return 1;
    }
  }
  return 0;
}


---- raw disasm ----
0044e840  MOV EAX,dword ptr [EDX + 0x20]
0044e843  PUSH ESI
0044e844  TEST ECX,ECX
0044e846  JS 0x0044e887
0044e848  MOV ESI,dword ptr [EAX + 0x44]
0044e84b  SUB ESI,dword ptr [EAX + 0x40]
0044e84e  SAR ESI,0x2
0044e851  CMP ECX,ESI
0044e853  JGE 0x0044e887
0044e855  MOV EAX,dword ptr [EAX + 0x40]
0044e858  MOV EAX,dword ptr [EAX + ECX*0x4]
0044e85b  TEST EAX,EAX
0044e85d  JZ 0x0044e887
0044e85f  MOV ECX,dword ptr [EDX + 0x2c]
0044e862  CMP ECX,dword ptr [EAX + 0x2c]
0044e865  JZ 0x0044e86b
0044e867  MOV AL,0x1
0044e869  POP ESI
0044e86a  RET
0044e86b  MOV ESI,dword ptr [EAX + 0x28]
0044e86e  PUSH ESI
0044e86f  CALL 0x0043a940
0044e874  TEST EAX,EAX
0044e876  JZ 0x0044e887
0044e878  PUSH ESI
0044e879  CALL 0x0043a940
0044e87e  TEST byte ptr [EAX + 0x19d],0x80
0044e885  JNZ 0x0044e867
0044e887  XOR AL,AL
0044e889  POP ESI
0044e88a  RET

================= 0044f3e0 FUN_0044f3e0 size=93 =================

void FUN_0044f3e0(void)

{
  int iVar1;
  int iVar2;
  int *unaff_EDI;
  
  iVar2 = *(int *)(unaff_EDI[1] + -0x14);
  if (iVar2 != 0) {
    iVar1 = FUN_0044dbf0(iVar2,0);
    if (0 < iVar1) {
      iVar1 = *(int *)(iVar2 + 0x38);
      iVar2 = FUN_0044dbf0(iVar2,0);
      if (((float)iVar1 / (float)iVar2 == 1.0) && (*unaff_EDI != unaff_EDI[1])) {
        unaff_EDI[1] = unaff_EDI[1] + -0x14;
      }
    }
  }
  return;
}


---- raw disasm ----
0044f3e0  PUSH EBP
0044f3e1  MOV EBP,ESP
0044f3e3  MOV EAX,dword ptr [EDI + 0x4]
0044f3e6  SUB ESP,0xc
0044f3e9  PUSH ESI
0044f3ea  MOV ESI,dword ptr [EAX + -0x14]
0044f3ed  TEST ESI,ESI
0044f3ef  JZ 0x0044f438
0044f3f1  PUSH 0x0
0044f3f3  PUSH ESI
0044f3f4  CALL 0x0044dbf0
0044f3f9  TEST EAX,EAX
0044f3fb  JLE 0x0044f438
0044f3fd  MOV EAX,dword ptr [ESI + 0x38]
0044f400  MOV dword ptr [EBP + -0x4],EAX
0044f403  FILD dword ptr [EBP + -0x4]   ; f32=
0044f406  PUSH 0x0
0044f408  PUSH ESI
0044f409  FSTP double ptr [EBP + -0xc]   ; f32=
0044f40c  CALL 0x0044dbf0
0044f411  MOV dword ptr [EBP + -0x4],EAX
0044f414  FILD dword ptr [EBP + -0x4]   ; f32=
0044f417  FDIVR double ptr [EBP + -0xc]   ; f32=
0044f41a  FSTP float ptr [EBP + -0x4]   ; f32=
0044f41d  FLD float ptr [EBP + -0x4]   ; f32=
0044f420  FLD1
0044f422  FUCOMPP
0044f424  FNSTSW AX
0044f426  TEST AH,0x44
0044f429  JP 0x0044f438
0044f42b  MOV EAX,dword ptr [EDI + 0x4]
0044f42e  CMP dword ptr [EDI],EAX
0044f430  JZ 0x0044f438
0044f432  ADD EAX,-0x14
0044f435  MOV dword ptr [EDI + 0x4],EAX
0044f438  POP ESI
0044f439  MOV ESP,EBP
0044f43b  POP EBP
0044f43c  RET

================= 0044dfb0 FUN_0044dfb0 size=63 =================

float10 FUN_0044dfb0(void)

{
  int iVar1;
  int iVar2;
  int unaff_ESI;
  
  iVar1 = FUN_0044dbf0(unaff_ESI,0);
  if (iVar1 < 1) {
    return (float10)0;
  }
  iVar1 = *(int *)(unaff_ESI + 0x38);
  iVar2 = FUN_0044dbf0(unaff_ESI,0);
  return (float10)((float)iVar1 / (float)iVar2);
}


---- raw disasm ----
0044dfb0  PUSH EBP
0044dfb1  MOV EBP,ESP
0044dfb3  SUB ESP,0xc
0044dfb6  PUSH 0x0
0044dfb8  PUSH ESI
0044dfb9  CALL 0x0044dbf0
0044dfbe  TEST EAX,EAX
0044dfc0  JG 0x0044dfc8
0044dfc2  FLDZ
0044dfc4  MOV ESP,EBP
0044dfc6  POP EBP
0044dfc7  RET
0044dfc8  MOV EAX,dword ptr [ESI + 0x38]
0044dfcb  MOV dword ptr [EBP + -0x4],EAX
0044dfce  FILD dword ptr [EBP + -0x4]   ; f32=
0044dfd1  PUSH 0x0
0044dfd3  PUSH ESI
0044dfd4  FSTP double ptr [EBP + -0xc]   ; f32=
0044dfd7  CALL 0x0044dbf0
0044dfdc  MOV dword ptr [EBP + -0x4],EAX
0044dfdf  FILD dword ptr [EBP + -0x4]   ; f32=
0044dfe2  FDIVR double ptr [EBP + -0xc]   ; f32=
0044dfe5  FSTP float ptr [EBP + -0x4]   ; f32=
0044dfe8  FLD float ptr [EBP + -0x4]   ; f32=
0044dfeb  MOV ESP,EBP
0044dfed  POP EBP
0044dfee  RET

================= 0048dba0 FUN_0048dba0 size=331 =================

undefined4 * FUN_0048dba0(undefined4 *param_1)

{
  void *_Dst;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  puStack_c = &LAB_004faf59;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  *param_1 = &PTR_FUN_00523c9c;
  param_1[0x18] = 0;
  param_1[0x19] = 0;
  param_1[0x1a] = 0;
  param_1[0x26] = 0xf;
  param_1[0x25] = 0;
  *(undefined1 *)(param_1 + 0x21) = 0;
  local_8 = 1;
  param_1[1] = 0x3f800000;
  param_1[2] = 0x3f800000;
  param_1[3] = 0xffffffff;
  param_1[4] = 0xffffffff;
  param_1[8] = 0;
  param_1[5] = 0;
  param_1[6] = 0;
  param_1[0xd] = 0x3f800000;
  param_1[7] = 0;
  *(undefined2 *)(param_1 + 9) = 0x100;
  param_1[0x10] = 0;
  *(undefined1 *)((int)param_1 + 0x26) = 0;
  param_1[10] = 0;
  param_1[0x11] = 0x3f800000;
  param_1[0xb] = 0;
  param_1[0x13] = 0x3f800000;
  param_1[0xc] = 0;
  *(undefined1 *)(param_1 + 0xe) = 0;
  param_1[0x17] = 0;
  param_1[0xf] = 1;
  param_1[0x12] = 0;
  param_1[0x14] = 0;
  *(undefined1 *)(param_1 + 0x15) = 0;
  param_1[0x16] = 0;
  _Dst = (void *)param_1[0x18];
  if (_Dst != (void *)param_1[0x19]) {
    memmove(_Dst,(void *)param_1[0x19],0);
    param_1[0x19] = _Dst;
  }
  param_1[0x1e] = 0x3f800000;
  param_1[0x1f] = 0;
  param_1[0x1c] = 0;
  param_1[0x20] = 0;
  *(undefined2 *)(param_1 + 0x1d) = 0;
  FUN_004029a0(&DAT_0051b42c,0);
  param_1[0x2b] = 0;
  param_1[0x28] = 0;
  param_1[0x29] = 0;
  param_1[0x2a] = 0;
  *(undefined1 *)(param_1 + 0x2c) = 0;
  *unaff_FS_OFFSET = local_10;
  return param_1;
}


---- raw disasm ----
0048dba0  PUSH EBP
0048dba1  MOV EBP,ESP
0048dba3  PUSH -0x1
0048dba5  PUSH 0x4faf59
0048dbaa  MOV EAX,FS:[0x0]
0048dbb0  PUSH EAX
0048dbb1  SUB ESP,0x8
0048dbb4  PUSH EBX
0048dbb5  PUSH ESI
0048dbb6  PUSH EDI
0048dbb7  MOV EAX,[0x00590580]
0048dbbc  XOR EAX,EBP
0048dbbe  PUSH EAX
0048dbbf  LEA EAX,[EBP + -0xc]
0048dbc2  MOV FS:[0x0],EAX
0048dbc8  MOV ESI,dword ptr [EBP + 0x8]
0048dbcb  XOR EBX,EBX
0048dbcd  MOV dword ptr [ESI],0x523c9c
0048dbd3  MOV dword ptr [ESI + 0x60],EBX
0048dbd6  MOV dword ptr [ESI + 0x64],EBX
0048dbd9  MOV dword ptr [ESI + 0x68],EBX
0048dbdc  MOV dword ptr [EBP + -0x4],EBX
0048dbdf  MOV dword ptr [ESI + 0x98],0xf
0048dbe9  MOV dword ptr [ESI + 0x94],EBX
0048dbef  MOV byte ptr [ESI + 0x84],BL
0048dbf5  MOV EAX,0x1
0048dbfa  MOV byte ptr [EBP + -0x4],AL
0048dbfd  FLD1
0048dbff  FST float ptr [ESI + 0x4]
0048dc02  OR ECX,0xffffffff
0048dc05  FST float ptr [ESI + 0x8]
0048dc08  MOV dword ptr [ESI + 0xc],ECX
0048dc0b  FLDZ
0048dc0d  MOV dword ptr [ESI + 0x10],ECX
0048dc10  FST float ptr [ESI + 0x20]
0048dc13  MOV dword ptr [ESI + 0x14],EBX
0048dc16  FXCH
0048dc18  MOV dword ptr [ESI + 0x18],EBX
0048dc1b  FST float ptr [ESI + 0x34]
0048dc1e  MOV dword ptr [ESI + 0x1c],EBX
0048dc21  FXCH
0048dc23  MOV word ptr [ESI + 0x24],0x100
0048dc29  FST float ptr [ESI + 0x40]
0048dc2c  MOV byte ptr [ESI + 0x26],BL
0048dc2f  FXCH
0048dc31  MOV dword ptr [ESI + 0x28],EBX
0048dc34  FST float ptr [ESI + 0x44]
0048dc37  MOV dword ptr [ESI + 0x2c],EBX
0048dc3a  FST float ptr [ESI + 0x4c]
0048dc3d  MOV dword ptr [ESI + 0x30],EBX
0048dc40  FXCH
0048dc42  MOV byte ptr [ESI + 0x38],BL
0048dc45  FST float ptr [ESI + 0x5c]
0048dc48  MOV dword ptr [ESI + 0x3c],EAX
0048dc4b  MOV dword ptr [ESI + 0x48],EBX
0048dc4e  MOV dword ptr [ESI + 0x50],EBX
0048dc51  MOV byte ptr [ESI + 0x54],BL
0048dc54  MOV dword ptr [ESI + 0x58],EBX
0048dc57  MOV EDX,dword ptr [ESI + 0x60]
0048dc5a  MOV EAX,dword ptr [ESI + 0x64]
0048dc5d  MOV dword ptr [EBP + -0x14],EDX
0048dc60  CMP EDX,EAX
0048dc62  JZ 0x0048dc8f
0048dc64  MOV ECX,EAX
0048dc66  FSTP ST1
0048dc68  SUB ECX,EAX
0048dc6a  FSTP ST0
0048dc6c  SAR ECX,0x2
0048dc6f  ADD ECX,ECX
0048dc71  ADD ECX,ECX
0048dc73  PUSH ECX
0048dc74  PUSH EAX
0048dc75  PUSH EDX
0048dc76  MOV dword ptr [EBP + -0x10],ECX
0048dc79  CALL dword ptr [0x0050e498]
0048dc7f  FLD1
0048dc81  MOV EAX,dword ptr [EBP + -0x10]
0048dc84  FLDZ
0048dc86  ADD ESP,0xc
0048dc89  ADD EAX,dword ptr [EBP + -0x14]
0048dc8c  MOV dword ptr [ESI + 0x64],EAX
0048dc8f  FXCH
0048dc91  PUSH EBX
0048dc92  FSTP float ptr [ESI + 0x78]
0048dc95  PUSH 0x51b42c
0048dc9a  LEA ECX,[ESI + 0x84]
0048dca0  FST float ptr [ESI + 0x7c]
0048dca3  MOV dword ptr [ESI + 0x70],EBX
0048dca6  FSTP float ptr [ESI + 0x80]
0048dcac  MOV word ptr [ESI + 0x74],BX
0048dcb0  CALL 0x004029a0
0048dcb5  FLDZ
0048dcb7  FSTP float ptr [ESI + 0xac]
0048dcbd  MOV dword ptr [ESI + 0xa0],EBX
0048dcc3  MOV dword ptr [ESI + 0xa4],EBX
0048dcc9  MOV dword ptr [ESI + 0xa8],EBX
0048dccf  MOV byte ptr [ESI + 0xb0],BL
0048dcd5  MOV EAX,ESI
0048dcd7  MOV ECX,dword ptr [EBP + -0xc]
0048dcda  MOV dword ptr FS:[0x0],ECX
0048dce1  POP ECX
0048dce2  POP EDI
0048dce3  POP ESI
0048dce4  POP EBX
0048dce5  MOV ESP,EBP
0048dce7  POP EBP
0048dce8  RET 0x4

005908d4  asInt=1086918619  asFloat32=6.2831855  asDouble64=5.370091495E-315
0052c140  asInt=1065353216  asFloat32=1.0  asDouble64=5.263544247E-315
