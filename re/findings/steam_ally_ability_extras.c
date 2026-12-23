######## 1. ConsumeType enum parser ########
"PowerUsingAction" @00523054
"ActionOrMoveOrDamage" @005230a4
"EndOfEnemyTurn" @005230c8
================= 0048ca00 FUN_0048ca00 size=1012 =================

undefined4 FUN_0048ca00(int param_1)

{
  char *pcVar1;
  undefined4 *puVar2;
  char *pcVar3;
  char cVar4;
  int in_EAX;
  char *pcVar5;
  undefined4 *puVar6;
  undefined4 uVar7;
  int iVar8;
  char *pcVar9;
  
  if (in_EAX == 0) {
    return 0;
  }
  FUN_0041d020(param_1 + 0x1c);
  puVar2 = *(undefined4 **)(in_EAX + 0x18);
  do {
    if (puVar2 == (undefined4 *)0x0) {
      return 1;
    }
    pcVar3 = (char *)*puVar2;
    pcVar5 = pcVar3;
    if (pcVar3 == (char *)0x0) {
      pcVar5 = &DAT_005a1020;
    }
    pcVar9 = "ConsumeType";
    if (pcVar3 == (char *)0x0) {
      iVar8 = 0;
    }
    else {
      iVar8 = puVar2[2];
    }
    pcVar1 = pcVar5 + iVar8;
    if (pcVar5 == pcVar1) {
LAB_0048cc70:
      pcVar5 = pcVar3;
      if (pcVar3 == (char *)0x0) {
        pcVar5 = &DAT_005a1020;
      }
      pcVar9 = "Effect";
      if (pcVar3 == (char *)0x0) {
        iVar8 = 0;
      }
      else {
        iVar8 = puVar2[2];
      }
      pcVar3 = pcVar5 + iVar8;
      if (pcVar5 != pcVar3) {
        do {
          if (*pcVar9 == '\0') goto LAB_0048cca7;
          if (*pcVar9 != *pcVar5) goto LAB_0048cd03;
          pcVar5 = pcVar5 + 1;
          pcVar9 = pcVar9 + 1;
        } while (pcVar5 != pcVar3);
        if (*pcVar9 == '\0') {
LAB_0048cca7:
          if (*pcVar5 == '\0') {
            puVar6 = operator_new(0x1c);
            if (puVar6 != (undefined4 *)0x0) {
              puVar6[4] = 0;
              *puVar6 = &PTR_FUN_00523c7c;
              puVar6[1] = 0xffffffff;
              puVar6[2] = 0xffffffff;
              puVar6[3] = 0xffffffff;
              puVar6[5] = 0xffffffff;
              puVar6[6] = 0xffffffff;
            }
            cVar4 = FUN_0048c250();
            if (cVar4 != '\0') {
              FUN_00436550();
            }
            goto LAB_0048cde1;
          }
        }
      }
LAB_0048cd03:
      cVar4 = FUN_0041d090();
      if (cVar4 == '\0') {
        cVar4 = FUN_0041d090();
        if (cVar4 == '\0') {
          cVar4 = FUN_0041d090();
          if (cVar4 == '\0') {
            cVar4 = FUN_0041d090();
            if (cVar4 == '\0') {
              cVar4 = FUN_0041d090();
              if (cVar4 == '\0') {
                cVar4 = FUN_0041d090();
                if (cVar4 == '\0') {
                  cVar4 = FUN_0041d090();
                  if (cVar4 == '\0') {
                    cVar4 = FUN_0041d090();
                    if (cVar4 != '\0') {
                      *(undefined1 *)(param_1 + 0x26) = 1;
                    }
                  }
                  else {
                    *(undefined1 *)(param_1 + 0x25) = 1;
                  }
                }
                else {
                  *(undefined1 *)(param_1 + 0x24) = 1;
                }
              }
              else {
                *(undefined1 *)(param_1 + 0x23) = 1;
              }
            }
            else {
              *(undefined1 *)(param_1 + 0x22) = 1;
            }
          }
          else {
            *(undefined1 *)(param_1 + 0x21) = 1;
          }
        }
        else {
          *(undefined1 *)(param_1 + 0x20) = 1;
        }
      }
      else {
        uVar7 = FUN_00426f70();
        *(undefined4 *)(param_1 + 0x18) = uVar7;
      }
    }
    else {
      do {
        if (*pcVar9 == '\0') goto LAB_0048ca7d;
        if (*pcVar9 != *pcVar5) goto LAB_0048cc70;
        pcVar5 = pcVar5 + 1;
        pcVar9 = pcVar9 + 1;
      } while (pcVar5 != pcVar1);
      if (*pcVar9 != '\0') goto LAB_0048cc70;
LAB_0048ca7d:
      if (*pcVar5 != '\0') goto LAB_0048cc70;
      pcVar3 = (char *)puVar2[1];
      pcVar5 = pcVar3;
      if (pcVar3 == (char *)0x0) {
        pcVar5 = &DAT_005a1020;
      }
      pcVar9 = "Use";
      if (pcVar3 == (char *)0x0) {
        iVar8 = 0;
      }
      else {
        iVar8 = puVar2[3];
      }
      pcVar3 = pcVar5 + iVar8;
      if (pcVar5 == pcVar3) {
LAB_0048cad9:
        cVar4 = FUN_0041d0e0();
        if (cVar4 == '\0') {
          cVar4 = FUN_0041d0e0();
          if (cVar4 == '\0') {
            cVar4 = FUN_0041d0e0();
            if (cVar4 == '\0') {
              cVar4 = FUN_0041d0e0();
              if (cVar4 == '\0') {
                cVar4 = FUN_0041d0e0();
                if (cVar4 == '\0') {
                  cVar4 = FUN_0041d0e0();
                  if (cVar4 == '\0') {
                    cVar4 = FUN_0041d0e0();
                    if (cVar4 == '\0') {
                      cVar4 = FUN_0041d0e0();
                      if (cVar4 == '\0') {
                        cVar4 = FUN_0041d0e0();
                        if (cVar4 == '\0') {
                          cVar4 = FUN_0041d0e0();
                          if (cVar4 == '\0') {
                            cVar4 = FUN_0041d0e0();
                            if (cVar4 == '\0') {
                              cVar4 = FUN_0041d0e0();
                              if (cVar4 == '\0') {
                                cVar4 = FUN_0041d0e0();
                                if (cVar4 != '\0') {
                                  *(undefined4 *)(param_1 + 4) = 0xd;
                                }
                              }
                              else {
                                *(undefined4 *)(param_1 + 4) = 0xc;
                              }
                            }
                            else {
                              *(undefined4 *)(param_1 + 4) = 0xb;
                            }
                          }
                          else {
                            *(undefined4 *)(param_1 + 4) = 10;
                          }
                        }
                        else {
                          *(undefined4 *)(param_1 + 4) = 9;
                        }
                      }
                      else {
                        *(undefined4 *)(param_1 + 4) = 8;
                      }
                    }
                    else {
                      *(undefined4 *)(param_1 + 4) = 7;
                    }
                  }
                  else {
                    *(undefined4 *)(param_1 + 4) = 6;
                  }
                }
                else {
                  *(undefined4 *)(param_1 + 4) = 5;
                }
              }
              else {
                *(undefined4 *)(param_1 + 4) = 4;
              }
            }
            else {
              *(undefined4 *)(param_1 + 4) = 3;
            }
          }
          else {
            *(undefined4 *)(param_1 + 4) = 2;
          }
        }
        else {
          *(undefined4 *)(param_1 + 4) = 1;
        }
      }
      else {
        do {
          if (*pcVar9 == '\0') goto LAB_0048cac5;
          if (*pcVar9 != *pcVar5) goto LAB_0048cad9;
          pcVar5 = pcVar5 + 1;
          pcVar9 = pcVar9 + 1;
        } while (pcVar5 != pcVar3);
        if (*pcVar9 != '\0') goto LAB_0048cad9;
LAB_0048cac5:
        if (*pcVar5 != '\0') goto LAB_0048cad9;
        *(undefined4 *)(param_1 + 4) = 0;
      }
    }
LAB_0048cde1:
    puVar2 = (undefined4 *)puVar2[0xb];
  } while( true );
}


---- raw disasm ----
0048ca00  PUSH EBP
0048ca01  MOV EBP,ESP
0048ca03  SUB ESP,0x8
0048ca06  PUSH EBX
0048ca07  PUSH ESI
0048ca08  MOV ESI,EAX
0048ca0a  PUSH EDI
0048ca0b  TEST ESI,ESI
0048ca0d  JNZ 0x0048ca1a
0048ca0f  XOR AL,AL
0048ca11  POP EDI
0048ca12  POP ESI
0048ca13  POP EBX
0048ca14  MOV ESP,EBP
0048ca16  POP EBP
0048ca17  RET 0x4
0048ca1a  MOV EAX,dword ptr [EBP + 0x8]
0048ca1d  ADD EAX,0x1c
0048ca20  PUSH EAX
0048ca21  MOV ECX,0x523028   ; "Range"
0048ca26  MOV EAX,ESI
0048ca28  CALL 0x0041d020
0048ca2d  MOV EBX,dword ptr [ESI + 0x18]
0048ca30  TEST EBX,EBX
0048ca32  JZ 0x0048cdec
0048ca38  MOV EDI,dword ptr [EBX]
0048ca3a  MOV EAX,EDI
0048ca3c  TEST EDI,EDI
0048ca3e  JNZ 0x0048ca45
0048ca40  MOV EAX,0x5a1020
0048ca45  MOV EDX,0x523030   ; "ConsumeType"
0048ca4a  TEST EDI,EDI
0048ca4c  JZ 0x0048ca53
0048ca4e  MOV ECX,dword ptr [EBX + 0x8]
0048ca51  JMP 0x0048ca55
0048ca53  XOR ECX,ECX
0048ca55  LEA ESI,[ECX + EAX*0x1]
0048ca58  CMP EAX,ESI
0048ca5a  JZ 0x0048cc70
0048ca60  MOV CL,byte ptr [EDX]
0048ca62  TEST CL,CL
0048ca64  JZ 0x0048ca7d
0048ca66  CMP CL,byte ptr [EAX]
0048ca68  JNZ 0x0048cc70
0048ca6e  INC EAX
0048ca6f  INC EDX
0048ca70  CMP EAX,ESI
0048ca72  JNZ 0x0048ca60
0048ca74  CMP byte ptr [EDX],0x0
0048ca77  JNZ 0x0048cc70
0048ca7d  CMP byte ptr [EAX],0x0
0048ca80  JNZ 0x0048cc70
0048ca86  MOV ECX,dword ptr [EBX + 0x4]
0048ca89  MOV EAX,ECX
0048ca8b  TEST ECX,ECX
0048ca8d  JNZ 0x0048ca94
0048ca8f  MOV EAX,0x5a1020
0048ca94  MOV EDX,0x52303c   ; "Use"
0048ca99  TEST ECX,ECX
0048ca9b  JZ 0x0048caa2
0048ca9d  MOV ECX,dword ptr [EBX + 0xc]
0048caa0  JMP 0x0048caa4
0048caa2  XOR ECX,ECX
0048caa4  LEA ESI,[ECX + EAX*0x1]
0048caa7  CMP EAX,ESI
0048caa9  JZ 0x0048cad9
0048caab  JMP 0x0048cab0
0048cab0  MOV CL,byte ptr [EDX]
0048cab2  TEST CL,CL
0048cab4  JZ 0x0048cac5
0048cab6  CMP CL,byte ptr [EAX]
0048cab8  JNZ 0x0048cad9
0048caba  INC EAX
0048cabb  INC EDX
0048cabc  CMP EAX,ESI
0048cabe  JNZ 0x0048cab0
0048cac0  CMP byte ptr [EDX],0x0
0048cac3  JNZ 0x0048cad9
0048cac5  CMP byte ptr [EAX],0x0
0048cac8  JNZ 0x0048cad9
0048caca  MOV ECX,dword ptr [EBP + 0x8]
0048cacd  MOV dword ptr [ECX + 0x4],0x0
0048cad4  JMP 0x0048cde1
0048cad9  MOV EDX,0x523040   ; "Action"
0048cade  MOV EAX,EBX
0048cae0  CALL 0x0041d0e0
0048cae5  TEST AL,AL
0048cae7  JZ 0x0048caf8
0048cae9  MOV EDX,dword ptr [EBP + 0x8]
0048caec  MOV dword ptr [EDX + 0x4],0x1
0048caf3  JMP 0x0048cde1
0048caf8  MOV EDX,0x51ab44   ; "Damaged"
0048cafd  MOV EAX,EBX
0048caff  CALL 0x0041d0e0
0048cb04  TEST AL,AL
0048cb06  JZ 0x0048cb17
0048cb08  MOV EAX,dword ptr [EBP + 0x8]
0048cb0b  MOV dword ptr [EAX + 0x4],0x2
0048cb12  JMP 0x0048cde1
0048cb17  MOV EDX,0x523048   ; "Triggered"
0048cb1c  MOV EAX,EBX
0048cb1e  CALL 0x0041d0e0
0048cb23  TEST AL,AL
0048cb25  JZ 0x0048cb36
0048cb27  MOV ECX,dword ptr [EBP + 0x8]
0048cb2a  MOV dword ptr [ECX + 0x4],0x3
0048cb31  JMP 0x0048cde1
0048cb36  MOV EDX,0x523054   ; "PowerUsingAction"
0048cb3b  MOV EAX,EBX
0048cb3d  CALL 0x0041d0e0
0048cb42  TEST AL,AL
0048cb44  JZ 0x0048cb55
0048cb46  MOV EDX,dword ptr [EBP + 0x8]
0048cb49  MOV dword ptr [EDX + 0x4],0x4
0048cb50  JMP 0x0048cde1
0048cb55  MOV EDX,0x523068   ; "ZeroShields"
0048cb5a  MOV EAX,EBX
0048cb5c  CALL 0x0041d0e0
0048cb61  TEST AL,AL
0048cb63  JZ 0x0048cb74
0048cb65  MOV EAX,dword ptr [EBP + 0x8]
0048cb68  MOV dword ptr [EAX + 0x4],0x5
0048cb6f  JMP 0x0048cde1
0048cb74  MOV EDX,0x523074   ; "DamagedPhysical"
0048cb79  MOV EAX,EBX
0048cb7b  CALL 0x0041d0e0
0048cb80  TEST AL,AL
0048cb82  JZ 0x0048cb93
0048cb84  MOV ECX,dword ptr [EBP + 0x8]
0048cb87  MOV dword ptr [ECX + 0x4],0x6
0048cb8e  JMP 0x0048cde1
0048cb93  MOV EDX,0x523084   ; "ActionOrMove"
0048cb98  MOV EAX,EBX
0048cb9a  CALL 0x0041d0e0
0048cb9f  TEST AL,AL
0048cba1  JZ 0x0048cbb2
0048cba3  MOV EDX,dword ptr [EBP + 0x8]
0048cba6  MOV dword ptr [EDX + 0x4],0x7
0048cbad  JMP 0x0048cde1
0048cbb2  MOV EDX,0x523094   ; "ActionOrDamage"
0048cbb7  MOV EAX,EBX
0048cbb9  CALL 0x0041d0e0
0048cbbe  TEST AL,AL
0048cbc0  JZ 0x0048cbd1
0048cbc2  MOV EAX,dword ptr [EBP + 0x8]
0048cbc5  MOV dword ptr [EAX + 0x4],0x8
0048cbcc  JMP 0x0048cde1
0048cbd1  MOV EDX,0x5230a4   ; "ActionOrMoveOrDamage"
0048cbd6  MOV EAX,EBX
0048cbd8  CALL 0x0041d0e0
0048cbdd  TEST AL,AL
0048cbdf  JZ 0x0048cbf0
0048cbe1  MOV ECX,dword ptr [EBP + 0x8]
0048cbe4  MOV dword ptr [ECX + 0x4],0x9
0048cbeb  JMP 0x0048cde1
0048cbf0  MOV EDX,0x5230bc   ; "EndOfTurn"
0048cbf5  MOV EAX,EBX
0048cbf7  CALL 0x0041d0e0
0048cbfc  TEST AL,AL
0048cbfe  JZ 0x0048cc0f
0048cc00  MOV EDX,dword ptr [EBP + 0x8]
0048cc03  MOV dword ptr [EDX + 0x4],0xa
0048cc0a  JMP 0x0048cde1
0048cc0f  MOV EDX,0x5230c8   ; "EndOfEnemyTurn"
0048cc14  MOV EAX,EBX
0048cc16  CALL 0x0041d0e0
0048cc1b  TEST AL,AL
0048cc1d  JZ 0x0048cc2e
0048cc1f  MOV EAX,dword ptr [EBP + 0x8]
0048cc22  MOV dword ptr [EAX + 0x4],0xb
0048cc29  JMP 0x0048cde1
0048cc2e  MOV EDX,0x51aaf0   ; "Move"
0048cc33  MOV EAX,EBX
0048cc35  CALL 0x0041d0e0
0048cc3a  TEST AL,AL
0048cc3c  JZ 0x0048cc4d
0048cc3e  MOV ECX,dword ptr [EBP + 0x8]
0048cc41  MOV dword ptr [ECX + 0x4],0xc
0048cc48  JMP 0x0048cde1
0048cc4d  MOV EDX,0x51aaf8   ; "Attack"
0048cc52  MOV EAX,EBX
0048cc54  CALL 0x0041d0e0
0048cc59  TEST AL,AL
0048cc5b  JZ 0x0048cde1
0048cc61  MOV EDX,dword ptr [EBP + 0x8]
0048cc64  MOV dword ptr [EDX + 0x4],0xd
0048cc6b  JMP 0x0048cde1
0048cc70  MOV EAX,EDI
0048cc72  TEST EDI,EDI
0048cc74  JNZ 0x0048cc7b
0048cc76  MOV EAX,0x5a1020
0048cc7b  MOV EDX,0x51cfb8   ; "Effect"
0048cc80  TEST EDI,EDI
0048cc82  JZ 0x0048cc89
0048cc84  MOV ECX,dword ptr [EBX + 0x8]
0048cc87  JMP 0x0048cc8b
0048cc89  XOR ECX,ECX
0048cc8b  LEA ESI,[ECX + EAX*0x1]
0048cc8e  CMP EAX,ESI
0048cc90  JZ 0x0048cd03
0048cc92  MOV CL,byte ptr [EDX]
0048cc94  TEST CL,CL
0048cc96  JZ 0x0048cca7
0048cc98  CMP CL,byte ptr [EAX]
0048cc9a  JNZ 0x0048cd03
0048cc9c  INC EAX
0048cc9d  INC EDX
0048cc9e  CMP EAX,ESI
0048cca0  JNZ 0x0048cc92
0048cca2  CMP byte ptr [EDX],0x0
0048cca5  JNZ 0x0048cd03
0048cca7  CMP byte ptr [EAX],0x0
0048ccaa  JNZ 0x0048cd03
0048ccac  PUSH 0x1c
0048ccae  CALL dword ptr [0x0050e49c]
0048ccb4  ADD ESP,0x4
0048ccb7  TEST EAX,EAX
0048ccb9  JZ 0x0048ccda
0048ccbb  FLDZ
0048ccbd  OR ECX,0xffffffff
0048ccc0  FSTP float ptr [EAX + 0x10]
0048ccc3  MOV dword ptr [EAX],0x523c7c
0048ccc9  MOV dword ptr [EAX + 0x4],ECX
0048cccc  MOV dword ptr [EAX + 0x8],ECX
0048cccf  MOV dword ptr [EAX + 0xc],ECX
0048ccd2  MOV dword ptr [EAX + 0x14],ECX
0048ccd5  MOV dword ptr [EAX + 0x18],ECX
0048ccd8  JMP 0x0048ccdc
0048ccda  XOR EAX,EAX
0048ccdc  MOV EDX,EBX
0048ccde  MOV ECX,EAX
0048cce0  MOV dword ptr [EBP + -0x4],EAX
0048cce3  CALL 0x0048c250
0048cce8  TEST AL,AL
0048ccea  JZ 0x0048cde1
0048ccf0  MOV EDI,dword ptr [EBP + 0x8]
0048ccf3  ADD EDI,0x8
0048ccf6  LEA EAX,[EBP + -0x4]
0048ccf9  CALL 0x00436550
0048ccfe  JMP 0x0048cde1
0048cd03  MOV EDX,0x5230d8   ; "Aura"
0048cd08  MOV EAX,EBX
0048cd0a  CALL 0x0041d090
0048cd0f  TEST AL,AL
0048cd11  JZ 0x0048cd31
0048cd13  MOV EAX,dword ptr [EBX + 0x4]
0048cd16  TEST EAX,EAX
0048cd18  JNZ 0x0048cd1f
0048cd1a  MOV EAX,0x5a1020
0048cd1f  MOV ESI,EAX
0048cd21  CALL 0x00426f70
0048cd26  MOV ECX,dword ptr [EBP + 0x8]
0048cd29  MOV dword ptr [ECX + 0x18],EAX
0048cd2c  JMP 0x0048cde1
0048cd31  MOV EDX,0x5230e0   ; "OnePerCaster"
0048cd36  MOV EAX,EBX
0048cd38  CALL 0x0041d090
0048cd3d  TEST AL,AL
0048cd3f  JZ 0x0048cd4d
0048cd41  MOV EDX,dword ptr [EBP + 0x8]
0048cd44  MOV byte ptr [EDX + 0x20],0x1
0048cd48  JMP 0x0048cde1
0048cd4d  MOV EDX,0x5230f0   ; "OnePerCasterPerUnit"
0048cd52  MOV EAX,EBX
0048cd54  CALL 0x0041d090
0048cd59  TEST AL,AL
0048cd5b  JZ 0x0048cd66
0048cd5d  MOV EAX,dword ptr [EBP + 0x8]
0048cd60  MOV byte ptr [EAX + 0x21],0x1
0048cd64  JMP 0x0048cde1
0048cd66  MOV EDX,0x523104   ; "DiesWithCaster"
0048cd6b  MOV EAX,EBX
0048cd6d  CALL 0x0041d090
0048cd72  TEST AL,AL
0048cd74  JZ 0x0048cd7f
0048cd76  MOV ECX,dword ptr [EBP + 0x8]
0048cd79  MOV byte ptr [ECX + 0x22],0x1
0048cd7d  JMP 0x0048cde1
0048cd7f  MOV EDX,0x523114   ; "ConsumesAllOthers"
0048cd84  MOV EAX,EBX
0048cd86  CALL 0x0041d090
0048cd8b  TEST AL,AL
0048cd8d  JZ 0x0048cd98
0048cd8f  MOV EDX,dword ptr [EBP + 0x8]
0048cd92  MOV byte ptr [EDX + 0x23],0x1
0048cd96  JMP 0x0048cde1
0048cd98  MOV EDX,0x523128   ; "UpgradesPuppet"
0048cd9d  MOV EAX,EBX
0048cd9f  CALL 0x0041d090
0048cda4  TEST AL,AL
0048cda6  JZ 0x0048cdb1
0048cda8  MOV EAX,dword ptr [EBP + 0x8]
0048cdab  MOV byte ptr [EAX + 0x24],0x1
0048cdaf  JMP 0x0048cde1
0048cdb1  MOV EDX,0x523138   ; "UnequipWithOngoingEnd"
0048cdb6  MOV EAX,EBX
0048cdb8  CALL 0x0041d090
0048cdbd  TEST AL,AL
0048cdbf  JZ 0x0048cdca
0048cdc1  MOV ECX,dword ptr [EBP + 0x8]
0048cdc4  MOV byte ptr [ECX + 0x25],0x1
0048cdc8  JMP 0x0048cde1
0048cdca  MOV EDX,0x523150   ; "EquipWithOngoingBegin"
0048cdcf  MOV EAX,EBX
0048cdd1  CALL 0x0041d090
0048cdd6  TEST AL,AL
0048cdd8  JZ 0x0048cde1
0048cdda  MOV EDX,dword ptr [EBP + 0x8]
0048cddd  MOV byte ptr [EDX + 0x26],0x1
0048cde1  MOV EBX,dword ptr [EBX + 0x2c]
0048cde4  TEST EBX,EBX
0048cde6  JNZ 0x0048ca38
0048cdec  POP EDI
0048cded  POP ESI
0048cdee  MOV AL,0x1
0048cdf0  POP EBX
0048cdf1  MOV ESP,EBP
0048cdf3  POP EBP
0048cdf4  RET 0x4

######## 2. Effect helpers ########
================= 00432250 FUN_00432250 size=575 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_00432250(undefined4 param_1,int param_2,float param_3)

{
  int iVar1;
  CCSprite *pCVar2;
  undefined4 uVar3;
  CCFadeOut *pCVar4;
  CCDelayTime *pCVar5;
  CCSequence *pCVar6;
  CCScaleTo *pCVar7;
  CCEaseOut *pCVar8;
  CCFadeIn *pCVar9;
  CCFiniteTimeAction *pCVar10;
  float fVar11;
  CCPoint local_10 [12];
  
  pCVar2 = cocos2d::CCSprite::spriteWithFile("NinjaSmoke_Top.png");
  cocos2d::CCObject::retain((CCObject *)pCVar2);
  (**(code **)(*(int *)pCVar2 + 0x48))(param_1);
  if (DAT_0059edbc != (int *)0x0) {
    FUN_00484f90(pCVar2);
  }
  (**(code **)(*DAT_0059edbc + 0xec))(pCVar2,param_2 + -10);
  (**(code **)(*(int *)(pCVar2 + 0x108) + 0xc))(0);
  iVar1 = *(int *)pCVar2;
  uVar3 = cocos2d::CCPoint::CCPoint(local_10,_DAT_0051f190,_DAT_00519e90);
  (**(code **)(iVar1 + 0x80))(uVar3);
  pCVar4 = cocos2d::CCFadeOut::actionWithDuration(_DAT_00519ebc);
  pCVar5 = cocos2d::CCDelayTime::actionWithDuration(_DAT_00519e50);
  pCVar6 = cocos2d::CCSequence::actionOneTwo
                     ((CCFiniteTimeAction *)pCVar5,(CCFiniteTimeAction *)pCVar4);
  fVar11 = _DAT_0052c12c;
  pCVar7 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0051f190,_DAT_0052c288);
  pCVar8 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar7,fVar11);
  pCVar9 = cocos2d::CCFadeIn::actionWithDuration(_DAT_0052c284);
  pCVar10 = cocos2d::CCSpawn::actions((CCFiniteTimeAction *)pCVar9,pCVar8,pCVar6);
  pCVar5 = cocos2d::CCDelayTime::actionWithDuration(param_3);
  pCVar6 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar5,pCVar10);
  cocos2d::CCNode::runAction((CCNode *)pCVar2,(CCAction *)pCVar6);
  pCVar2 = cocos2d::CCSprite::spriteWithFile("NinjaSmoke_Bottom.png");
  cocos2d::CCObject::retain((CCObject *)pCVar2);
  (**(code **)(*(int *)pCVar2 + 0x48))(param_1);
  if (DAT_0059edbc != (int *)0x0) {
    FUN_00484f90(pCVar2);
  }
  (**(code **)(*DAT_0059edbc + 0xec))(pCVar2,param_2 + 1000);
  (**(code **)(*(int *)(pCVar2 + 0x108) + 0xc))(0);
  pCVar4 = cocos2d::CCFadeOut::actionWithDuration(_DAT_00519ebc);
  pCVar5 = cocos2d::CCDelayTime::actionWithDuration(_DAT_00519e50);
  pCVar6 = cocos2d::CCSequence::actionOneTwo
                     ((CCFiniteTimeAction *)pCVar5,(CCFiniteTimeAction *)pCVar4);
  fVar11 = _DAT_0052c12c;
  pCVar7 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0051f190,_DAT_0052c288);
  pCVar8 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar7,fVar11);
  pCVar9 = cocos2d::CCFadeIn::actionWithDuration(_DAT_0052c284);
  pCVar10 = cocos2d::CCSpawn::actions((CCFiniteTimeAction *)pCVar9,pCVar8,pCVar6);
  pCVar5 = cocos2d::CCDelayTime::actionWithDuration(param_3);
  pCVar6 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar5,pCVar10);
  cocos2d::CCNode::runAction((CCNode *)pCVar2,(CCAction *)pCVar6);
  return;
}


---- raw disasm ----
00432250  PUSH EBP
00432251  MOV EBP,ESP
00432253  SUB ESP,0x10
00432256  PUSH EBX
00432257  PUSH ESI
00432258  PUSH EDI
00432259  PUSH 0x51d4b8   ; "NinjaSmoke_Top.png"
0043225e  CALL dword ptr [0x0050ee14]
00432264  MOV ESI,EAX
00432266  ADD ESP,0x4
00432269  MOV ECX,ESI
0043226b  CALL dword ptr [0x0050ee2c]
00432271  MOV ECX,dword ptr [EBP + 0x8]
00432274  MOV EAX,dword ptr [ESI]
00432276  MOV EDX,dword ptr [EAX + 0x48]
00432279  PUSH ECX
0043227a  MOV ECX,ESI
0043227c  CALL EDX
0043227e  MOV EAX,[0x0059edbc]
00432283  TEST EAX,EAX
00432285  JZ 0x00432292
00432287  PUSH ESI
00432288  CALL 0x00484f90
0043228d  MOV EAX,[0x0059edbc]
00432292  MOV ECX,dword ptr [EBP + 0xc]
00432295  MOV EDX,dword ptr [EAX]
00432297  MOV EDX,dword ptr [EDX + 0xec]
0043229d  ADD ECX,-0xa
004322a0  PUSH ECX
004322a1  PUSH ESI
004322a2  MOV ECX,EAX
004322a4  CALL EDX
004322a6  MOV EAX,dword ptr [ESI + 0x108]
004322ac  MOV EDX,dword ptr [EAX + 0xc]
004322af  LEA ECX,[ESI + 0x108]
004322b5  PUSH 0x0
004322b7  CALL EDX
004322b9  FLD float ptr [0x00519e90]
004322bf  MOV EDI,dword ptr [ESI]
004322c1  SUB ESP,0x8
004322c4  FSTP float ptr [ESP + 0x4]
004322c8  LEA ECX,[EBP + -0xc]
004322cb  FLD float ptr [0x0051f190]
004322d1  FSTP float ptr [ESP]
004322d4  CALL dword ptr [0x0050e804]
004322da  PUSH EAX
004322db  MOV EAX,dword ptr [EDI + 0x80]
004322e1  MOV ECX,ESI
004322e3  CALL EAX
004322e5  FLD float ptr [0x00519ebc]
004322eb  PUSH 0x0
004322ed  PUSH ECX
004322ee  FSTP float ptr [ESP]
004322f1  CALL dword ptr [0x0050ec78]
004322f7  FLD float ptr [0x00519e50]
004322fd  MOV EDI,dword ptr [0x0050ec8c]
00432303  ADD ESP,0x4
00432306  PUSH EAX
00432307  PUSH ECX
00432308  FSTP float ptr [ESP]
0043230b  CALL EDI
0043230d  MOV EBX,dword ptr [0x0050edc0]
00432313  ADD ESP,0x4
00432316  PUSH EAX
00432317  CALL EBX
00432319  FLD float ptr [0x0052c12c]
0043231f  ADD ESP,0x8
00432322  PUSH EAX
00432323  SUB ESP,0xc
00432326  FSTP float ptr [ESP + 0x8]
0043232a  FLD float ptr [0x0052c288]
00432330  FSTP float ptr [ESP + 0x4]
00432334  FLD float ptr [0x0051f190]
0043233a  FSTP float ptr [ESP]
0043233d  CALL dword ptr [0x0050edf4]
00432343  ADD ESP,0x8
00432346  PUSH EAX
00432347  CALL dword ptr [0x0050ec7c]
0043234d  FLD float ptr [0x0052c284]
00432353  ADD ESP,0x8
00432356  PUSH EAX
00432357  PUSH ECX
00432358  FSTP float ptr [ESP]
0043235b  CALL dword ptr [0x0050ec6c]
00432361  ADD ESP,0x4
00432364  PUSH EAX
00432365  CALL dword ptr [0x0050ec60]
0043236b  FLD float ptr [EBP + 0x10]
0043236e  ADD ESP,0x10
00432371  PUSH EAX
00432372  PUSH ECX
00432373  FSTP float ptr [ESP]
00432376  CALL EDI
00432378  ADD ESP,0x4
0043237b  PUSH EAX
0043237c  CALL EBX
0043237e  ADD ESP,0x8
00432381  PUSH EAX
00432382  MOV ECX,ESI
00432384  CALL dword ptr [0x0050edf0]
0043238a  PUSH 0x51d4cc   ; "NinjaSmoke_Bottom.png"
0043238f  CALL dword ptr [0x0050ee14]
00432395  MOV ESI,EAX
00432397  ADD ESP,0x4
0043239a  MOV ECX,ESI
0043239c  CALL dword ptr [0x0050ee2c]
004323a2  MOV EDX,dword ptr [ESI]
004323a4  MOV EAX,dword ptr [EBP + 0x8]
004323a7  MOV EDX,dword ptr [EDX + 0x48]
004323aa  PUSH EAX
004323ab  MOV ECX,ESI
004323ad  CALL EDX
004323af  MOV EAX,[0x0059edbc]
004323b4  TEST EAX,EAX
004323b6  JZ 0x004323c3
004323b8  PUSH ESI
004323b9  CALL 0x00484f90
004323be  MOV EAX,[0x0059edbc]
004323c3  MOV ECX,dword ptr [EBP + 0xc]
004323c6  MOV EDX,dword ptr [EAX]
004323c8  MOV EDX,dword ptr [EDX + 0xec]
004323ce  ADD ECX,0x3e8
004323d4  PUSH ECX
004323d5  PUSH ESI
004323d6  MOV ECX,EAX
004323d8  CALL EDX
004323da  MOV EAX,dword ptr [ESI + 0x108]
004323e0  MOV EDX,dword ptr [EAX + 0xc]
004323e3  LEA ECX,[ESI + 0x108]
004323e9  PUSH 0x0
004323eb  CALL EDX
004323ed  FLD float ptr [0x00519ebc]
004323f3  PUSH 0x0
004323f5  PUSH ECX
004323f6  FSTP float ptr [ESP]
004323f9  CALL dword ptr [0x0050ec78]
004323ff  FLD float ptr [0x00519e50]
00432405  ADD ESP,0x4
00432408  PUSH EAX
00432409  PUSH ECX
0043240a  FSTP float ptr [ESP]
0043240d  CALL EDI
0043240f  ADD ESP,0x4
00432412  PUSH EAX
00432413  CALL EBX
00432415  FLD float ptr [0x0052c12c]
0043241b  ADD ESP,0x8
0043241e  PUSH EAX
0043241f  SUB ESP,0xc
00432422  FSTP float ptr [ESP + 0x8]
00432426  FLD float ptr [0x0052c288]
0043242c  FSTP float ptr [ESP + 0x4]
00432430  FLD float ptr [0x0051f190]
00432436  FSTP float ptr [ESP]
00432439  CALL dword ptr [0x0050edf4]
0043243f  ADD ESP,0x8
00432442  PUSH EAX
00432443  CALL dword ptr [0x0050ec7c]
00432449  FLD float ptr [0x0052c284]
0043244f  ADD ESP,0x8
00432452  PUSH EAX
00432453  PUSH ECX
00432454  FSTP float ptr [ESP]
00432457  CALL dword ptr [0x0050ec6c]
0043245d  ADD ESP,0x4
00432460  PUSH EAX
00432461  CALL dword ptr [0x0050ec60]
00432467  FLD float ptr [EBP + 0x10]
0043246a  ADD ESP,0x10
0043246d  PUSH EAX
0043246e  PUSH ECX
0043246f  FSTP float ptr [ESP]
00432472  CALL EDI
00432474  ADD ESP,0x4
00432477  PUSH EAX
00432478  CALL EBX
0043247a  ADD ESP,0x8
0043247d  PUSH EAX
0043247e  MOV ECX,ESI
00432480  CALL dword ptr [0x0050edf0]
00432486  POP EDI
00432487  POP ESI
00432488  POP EBX
00432489  MOV ESP,EBP
0043248b  POP EBP
0043248c  RET 0xc

================= 00434ff0 FUN_00434ff0 size=123 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

CCNode * FUN_00434ff0(undefined4 param_1,float param_2,undefined4 param_3)

{
  undefined4 in_EAX;
  CCNode *this;
  undefined4 uVar1;
  CCShow *pCVar2;
  CCDelayTime *pCVar3;
  CCFiniteTimeAction *pCVar4;
  
  this = (CCNode *)FUN_00434ef0(in_EAX);
  (**(code **)(*(int *)this + 0x78))(0);
  (**(code **)(*(int *)this + 0x48))(param_1);
  (**(code **)(*(int *)this + 0x3c))(param_3);
  uVar1 = FUN_004979a0(0x1e,0,_DAT_00519e40,0);
  pCVar2 = cocos2d::CCShow::action();
  pCVar3 = cocos2d::CCDelayTime::actionWithDuration(param_2);
  pCVar4 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar3,pCVar2,uVar1);
  cocos2d::CCNode::runAction(this,(CCAction *)pCVar4);
  return this;
}


---- raw disasm ----
00434ff0  PUSH EBP
00434ff1  MOV EBP,ESP
00434ff3  PUSH ESI
00434ff4  PUSH EAX
00434ff5  CALL 0x00434ef0
00434ffa  MOV ESI,EAX
00434ffc  MOV EDX,dword ptr [ESI]
00434ffe  MOV EAX,dword ptr [EDX + 0x78]
00435001  PUSH 0x0
00435003  MOV ECX,ESI
00435005  CALL EAX
00435007  MOV EDX,dword ptr [ESI]
00435009  MOV EAX,dword ptr [EBP + 0x8]
0043500c  MOV EDX,dword ptr [EDX + 0x48]
0043500f  PUSH EAX
00435010  MOV ECX,ESI
00435012  CALL EDX
00435014  MOV ECX,dword ptr [EBP + 0x10]
00435017  MOV EAX,dword ptr [ESI]
00435019  MOV EDX,dword ptr [EAX + 0x3c]
0043501c  PUSH ECX
0043501d  MOV ECX,ESI
0043501f  CALL EDX
00435021  FLD float ptr [0x00519e40]
00435027  PUSH 0x0
00435029  PUSH ECX
0043502a  FSTP float ptr [ESP]
0043502d  PUSH 0x0
0043502f  PUSH 0x1e
00435031  CALL 0x004979a0
00435036  ADD ESP,0xc
00435039  PUSH EAX
0043503a  CALL dword ptr [0x0050ec90]
00435040  FLD float ptr [EBP + 0xc]
00435043  PUSH EAX
00435044  PUSH ECX
00435045  FSTP float ptr [ESP]
00435048  CALL dword ptr [0x0050ec8c]
0043504e  ADD ESP,0x4
00435051  PUSH EAX
00435052  CALL dword ptr [0x0050ec98]
00435058  ADD ESP,0x10
0043505b  PUSH EAX
0043505c  MOV ECX,ESI
0043505e  CALL dword ptr [0x0050edf0]
00435064  MOV EAX,ESI
00435066  POP ESI
00435067  POP EBP
00435068  RET 0xc

######## 3. Timing constants ########
0052c284  asFloat32=0.001  asDouble64=0.025000009366311134
00519e90  asFloat32=0.1  asDouble64=7.291119382170269E-304
0051f070  asFloat32=0.4  asDouble64=7.203087228493492E252
0052c668  asFloat32=0.19999999  asDouble64=-2.997596340100142E19
0052c540  asFloat32=-1.0842022E-19  asDouble64=0.05000000074505806
0052c130  asFloat32=0.0  asDouble64=0.5
0052c640  asFloat32=1000.0  asDouble64=1.548112659120128E15
0052c268  asFloat32=0.0  asDouble64=12.0
0052c680  asFloat32=0.52  asDouble64=5.223756824E-315
0052c158  asFloat32=-1.0  asDouble64=1.58735232E-314
00519e40  asFloat32=0.15  asDouble64=4.368035640895911E-22
0052c1c8  asFloat32=0.05  asDouble64=1.1920931677344982E-7
0051f190  asFloat32=0.5  asDouble64=1.239730872495008E224
00519ebc  asFloat32=0.2  asDouble64=5.164075695E-315
0052c288  asFloat32=1.2  asDouble64=5.271833295E-315
0052c12c  asFloat32=2.0  asDouble64=5.304989477E-315
00519e50  asFloat32=0.3  asDouble64=7.2911193930348876E-304
