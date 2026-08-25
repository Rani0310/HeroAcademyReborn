// ================= 00404120 FUN_00404120 =================

int FUN_00404120(void)

{
  int iVar1;
  char *unaff_ESI;
  
  iVar1 = _stricmp(unaff_ESI,"Idle");
  if (iVar1 == 0) {
    return 0;
  }
  iVar1 = _stricmp(unaff_ESI,"IdleWeak");
  if (iVar1 == 0) {
    return 1;
  }
  iVar1 = _stricmp(unaff_ESI,"IdleActive");
  if (iVar1 == 0) {
    return 2;
  }
  iVar1 = _stricmp(unaff_ESI,"IdleFull");
  if (iVar1 == 0) {
    return 3;
  }
  iVar1 = _stricmp(unaff_ESI,"Select");
  if (iVar1 == 0) {
    return 4;
  }
  iVar1 = _stricmp(unaff_ESI,"Place");
  if (iVar1 == 0) {
    return 5;
  }
  iVar1 = _stricmp(unaff_ESI,"Deploy");
  if (iVar1 == 0) {
    return 6;
  }
  iVar1 = _stricmp(unaff_ESI,"PickedUp");
  if (iVar1 == 0) {
    return 7;
  }
  iVar1 = _stricmp(unaff_ESI,"Move");
  if (iVar1 == 0) {
    return 8;
  }
  iVar1 = _stricmp(unaff_ESI,"Attack");
  if (iVar1 == 0) {
    return 9;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackBig");
  if (iVar1 == 0) {
    return 10;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackMelee");
  if (iVar1 == 0) {
    return 0xb;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackDouble");
  if (iVar1 == 0) {
    return 0xc;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackUpgrade");
  if (iVar1 == 0) {
    return 0xd;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackThrow");
  if (iVar1 == 0) {
    return 0xe;
  }
  iVar1 = _stricmp(unaff_ESI,"Damaged");
  if (iVar1 == 0) {
    return 0xf;
  }
  iVar1 = _stricmp(unaff_ESI,"DamagedUpgrade");
  if (iVar1 == 0) {
    return 0x10;
  }
  iVar1 = _stricmp(unaff_ESI,"DamagedMagic");
  if (iVar1 == 0) {
    return 0x11;
  }
  iVar1 = _stricmp(unaff_ESI,"DamagedMagicBig");
  if (iVar1 == 0) {
    return 0x12;
  }
  iVar1 = _stricmp(unaff_ESI,"KnockedOut");
  if (iVar1 == 0) {
    return 0x13;
  }
  iVar1 = _stricmp(unaff_ESI,"KnockedOutIdle");
  if (iVar1 == 0) {
    return 0x14;
  }
  iVar1 = _stricmp(unaff_ESI,"Death");
  if (iVar1 == 0) {
    return 0x15;
  }
  iVar1 = _stricmp(unaff_ESI,"Ability");
  if (iVar1 == 0) {
    return 0x16;
  }
  iVar1 = _stricmp(unaff_ESI,"Bored");
  if (iVar1 == 0) {
    return 0x17;
  }
  iVar1 = _stricmp(unaff_ESI,"Revived");
  if (iVar1 == 0) {
    return 0x18;
  }
  iVar1 = _stricmp(unaff_ESI,"UpgradeArmor");
  if (iVar1 == 0) {
    return 0x19;
  }
  iVar1 = _stricmp(unaff_ESI,"UpgradeWeapon");
  if (iVar1 == 0) {
    return 0x1a;
  }
  iVar1 = _stricmp(unaff_ESI,"UpgradeTrinket");
  if (iVar1 == 0) {
    return 0x1b;
  }
  iVar1 = _stricmp(unaff_ESI,"UpgradeScroll");
  if (iVar1 == 0) {
    return 0x1c;
  }
  iVar1 = _stricmp(unaff_ESI,"Sleep");
  if (iVar1 == 0) {
    return 0x1d;
  }
  iVar1 = _stricmp(unaff_ESI,"Play");
  if (iVar1 == 0) {
    return 0x1e;
  }
  iVar1 = _stricmp(unaff_ESI,"Taunt");
  if (iVar1 == 0) {
    return 0x1f;
  }
  iVar1 = _stricmp(unaff_ESI,"Taunt2");
  if (iVar1 == 0) {
    return 0x20;
  }
  iVar1 = _stricmp(unaff_ESI,"Taunt3");
  if (iVar1 == 0) {
    return 0x21;
  }
  iVar1 = _stricmp(unaff_ESI,"Consume");
  if (iVar1 == 0) {
    return 0x22;
  }
  iVar1 = _stricmp(unaff_ESI,"Birth");
  if (iVar1 == 0) {
    return 0x23;
  }
  iVar1 = _stricmp(unaff_ESI,"Play2");
  if (iVar1 == 0) {
    return 0x24;
  }
  iVar1 = _stricmp(unaff_ESI,"Idle2");
  if (iVar1 == 0) {
    return 0x25;
  }
  iVar1 = _stricmp(unaff_ESI,"Death2");
  if (iVar1 == 0) {
    return 0x26;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackBigMelee");
  if (iVar1 == 0) {
    return 0x27;
  }
  iVar1 = _stricmp(unaff_ESI,"TauntReaction");
  if (iVar1 == 0) {
    return 0x28;
  }
  iVar1 = _stricmp(unaff_ESI,"Cheer");
  if (iVar1 == 0) {
    return 0x29;
  }
  iVar1 = _stricmp(unaff_ESI,"Defeated");
  if (iVar1 == 0) {
    return 0x2a;
  }
  iVar1 = _stricmp(unaff_ESI,"Defeated2");
  if (iVar1 == 0) {
    return 0x2b;
  }
  iVar1 = _stricmp(unaff_ESI,"Defeated3");
  if (iVar1 == 0) {
    return 0x2c;
  }
  iVar1 = _stricmp(unaff_ESI,"Defeated4");
  if (iVar1 == 0) {
    return 0x2d;
  }
  iVar1 = _stricmp(unaff_ESI,"Defeated5");
  if (iVar1 == 0) {
    return 0x2e;
  }
  iVar1 = _stricmp(unaff_ESI,"GainBloodRage");
  if (iVar1 == 0) {
    return 0x2f;
  }
  iVar1 = _stricmp(unaff_ESI,"Ability2");
  if (iVar1 == 0) {
    return 0x30;
  }
  iVar1 = _stricmp(unaff_ESI,"AbilityBig");
  if (iVar1 == 0) {
    return 0x31;
  }
  iVar1 = _stricmp(unaff_ESI,"AttackMove");
  if (iVar1 == 0) {
    return 0x32;
  }
  iVar1 = _stricmp(unaff_ESI,"IdleTileRack");
  return (-(uint)(iVar1 != 0) & 0xffffffcc) + 0x33;
}



// ================= 004517a0 FUN_004517a0 =================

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



// ================= 0048ca00 FUN_0048ca00 =================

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



// ================= 0049c650 FUN_0049c650 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 * __fastcall FUN_0049c650(char *param_1)

{
  undefined4 uVar1;
  int iVar2;
  undefined4 *puVar3;
  void *pvVar4;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004f7fd0;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar2 = _stricmp(param_1,"OverrideAttachment");
  if (iVar2 == 0) {
    puVar3 = operator_new(0x24);
    uVar1 = _DAT_0052c158;
    if (puVar3 != (undefined4 *)0x0) {
      *puVar3 = &PTR_FUN_0052412c;
      puVar3[1] = uVar1;
      puVar3[4] = 0;
      puVar3[5] = 0;
      puVar3[6] = 0;
      *unaff_FS_OFFSET = local_10;
      return puVar3;
    }
  }
  else {
    iVar2 = _stricmp(param_1,"PlaySound");
    if (iVar2 == 0) {
      puVar3 = operator_new(0x28);
      uVar1 = _DAT_0052c158;
      if (puVar3 != (undefined4 *)0x0) {
        *puVar3 = &PTR_FUN_00524138;
        puVar3[1] = uVar1;
        puVar3[7] = 0xf;
        puVar3[6] = 0;
        *(undefined1 *)(puVar3 + 2) = 0;
        *(undefined2 *)(puVar3 + 9) = 1;
        *unaff_FS_OFFSET = local_10;
        return puVar3;
      }
    }
    else {
      iVar2 = _stricmp(param_1,"SpawnParticle");
      if (iVar2 == 0) {
        pvVar4 = operator_new(0x30);
        local_8 = 0;
        if (pvVar4 != (void *)0x0) {
          puVar3 = (undefined4 *)FUN_0049c860(pvVar4);
          *unaff_FS_OFFSET = local_10;
          return puVar3;
        }
      }
      else {
        iVar2 = _stricmp(param_1,"SpawnEffectGroup");
        if (iVar2 == 0) {
          puVar3 = operator_new(0x18);
          if (puVar3 != (undefined4 *)0x0) {
            puVar3[1] = _DAT_0052c158;
            local_8 = 2;
            *puVar3 = &PTR_FUN_00524144;
            cocos2d::CCPoint::CCPoint((CCPoint *)(puVar3 + 3));
            *puVar3 = &PTR_FUN_0052415c;
            *unaff_FS_OFFSET = local_10;
            return puVar3;
          }
        }
        else {
          iVar2 = _stricmp(param_1,"Attack");
          if (iVar2 == 0) {
            puVar3 = operator_new(8);
            uVar1 = _DAT_0052c158;
            if (puVar3 != (undefined4 *)0x0) {
              *puVar3 = &PTR_FUN_00524168;
              puVar3[1] = uVar1;
              *unaff_FS_OFFSET = local_10;
              return puVar3;
            }
          }
          else {
            iVar2 = _stricmp(param_1,"Ability");
            if (iVar2 == 0) {
              puVar3 = operator_new(8);
              uVar1 = _DAT_0052c158;
              if (puVar3 != (undefined4 *)0x0) {
                *puVar3 = &PTR_FUN_00524174;
                puVar3[1] = uVar1;
                *unaff_FS_OFFSET = local_10;
                return puVar3;
              }
            }
          }
        }
      }
    }
  }
  *unaff_FS_OFFSET = local_10;
  return (undefined4 *)0x0;
}



// ================= 0048f220 FUN_0048f220 =================

void __thiscall FUN_0048f220(int param_1,int param_2)

{
  char cVar1;
  char *pcVar2;
  undefined4 uVar3;
  undefined1 *puVar4;
  int iVar5;
  undefined4 *puVar6;
  void **ppvVar7;
  float *pfVar8;
  char *pcVar9;
  char *pcVar10;
  undefined4 *puVar11;
  int *unaff_FS_OFFSET;
  undefined4 **ppuVar12;
  uint uVar13;
  CCPoint local_b0 [8];
  undefined4 local_a8;
  int local_a4;
  undefined4 *local_a0;
  undefined4 *local_9c;
  float *local_98;
  byte local_91;
  int local_90;
  char local_89;
  void *local_88 [5];
  uint local_74;
  void *local_6c [4];
  undefined4 local_5c;
  uint local_58;
  void *local_50 [4];
  undefined4 local_40;
  uint local_3c;
  void *local_34 [4];
  void *local_24;
  void *local_20;
  uint local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_0050260e;
  local_10 = *unaff_FS_OFFSET;
  local_18 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_90 = param_1;
  if (param_2 != 0) {
    uVar13 = local_18;
    for (puVar11 = *(undefined4 **)(param_2 + 0x18); local_9c = puVar11,
        puVar11 != (undefined4 *)0x0; puVar11 = (undefined4 *)puVar11[0xb]) {
      pcVar10 = (char *)*puVar11;
      pcVar2 = pcVar10;
      if (pcVar10 == (char *)0x0) {
        pcVar2 = &DAT_005a1020;
      }
      pcVar9 = "Type";
      if (pcVar10 == (char *)0x0) {
        iVar5 = 0;
      }
      else {
        iVar5 = puVar11[2];
      }
      pcVar10 = pcVar2 + iVar5;
      if (pcVar2 == pcVar10) {
LAB_0048f391:
        pcVar10 = (char *)*puVar11;
        pcVar2 = pcVar10;
        if (pcVar10 == (char *)0x0) {
          pcVar2 = &DAT_005a1020;
        }
        pcVar9 = "Art";
        if (pcVar10 == (char *)0x0) {
          iVar5 = 0;
        }
        else {
          iVar5 = puVar11[2];
        }
        pcVar10 = pcVar2 + iVar5;
        if (pcVar2 != pcVar10) {
          do {
            if (*pcVar9 == '\0') goto LAB_0048f3ca;
            if (*pcVar9 != *pcVar2) goto LAB_0048f3f8;
            pcVar2 = pcVar2 + 1;
            pcVar9 = pcVar9 + 1;
          } while (pcVar2 != pcVar10);
          if (*pcVar9 == '\0') {
LAB_0048f3ca:
            if (*pcVar2 == '\0') {
              pcVar10 = (char *)puVar11[1];
              if (pcVar10 == (char *)0x0) {
                pcVar10 = &DAT_005a1020;
              }
              pcVar2 = pcVar10;
              do {
                cVar1 = *pcVar2;
                pcVar2 = pcVar2 + 1;
              } while (cVar1 != '\0');
              FUN_004029a0(pcVar10,(int)pcVar2 - (int)(pcVar10 + 1));
              goto LAB_0048fda1;
            }
          }
        }
LAB_0048f3f8:
        cVar1 = FUN_0041d090(uVar13);
        if (cVar1 == '\0') {
          cVar1 = FUN_0041d090();
          if (cVar1 == '\0') {
            cVar1 = FUN_0041d090();
            if (cVar1 == '\0') {
              cVar1 = FUN_0041d090();
              if (cVar1 == '\0') {
                cVar1 = FUN_0041d090();
                if (cVar1 == '\0') {
                  cVar1 = FUN_0041d090();
                  if (cVar1 == '\0') {
                    cVar1 = FUN_0041d090();
                    if (cVar1 == '\0') {
                      cVar1 = FUN_0041d090();
                      if (cVar1 == '\0') {
                        cVar1 = FUN_0041d090();
                        if (cVar1 == '\0') {
                          cVar1 = FUN_0041d090();
                          if (cVar1 == '\0') {
                            cVar1 = FUN_0041d090();
                            if (cVar1 == '\0') {
                              cVar1 = FUN_0041d090();
                              if (cVar1 == '\0') {
                                cVar1 = FUN_0041d090();
                                if (cVar1 == '\0') {
                                  cVar1 = FUN_0041d090();
                                  if (cVar1 == '\0') {
                                    cVar1 = FUN_0041d090();
                                    if (cVar1 == '\0') {
                                      cVar1 = FUN_0041d090();
                                      if (cVar1 == '\0') {
                                        cVar1 = FUN_0041d090();
                                        if (cVar1 == '\0') {
                                          cVar1 = FUN_0041d090();
                                          if (cVar1 == '\0') {
                                            cVar1 = FUN_0041d090();
                                            if (cVar1 == '\0') {
                                              cVar1 = FUN_0041d090();
                                              if (cVar1 == '\0') {
                                                cVar1 = FUN_0041d090();
                                                if (cVar1 == '\0') {
                                                  cVar1 = FUN_0041d090();
                                                  if (cVar1 == '\0') {
                                                    cVar1 = FUN_0041d090();
                                                    if (cVar1 == '\0') {
                                                      cVar1 = FUN_0041d090();
                                                      if (cVar1 == '\0') {
                                                        cVar1 = FUN_0041d090();
                                                        if (cVar1 == '\0') {
                                                          cVar1 = FUN_0041d090();
                                                          if (cVar1 == '\0') {
                                                            cVar1 = FUN_0041d090();
                                                            if (cVar1 == '\0') {
                                                              cVar1 = FUN_0041d090();
                                                              if (cVar1 == '\0') {
                                                                cVar1 = FUN_0041d090();
                                                                if (cVar1 == '\0') {
                                                                  cVar1 = FUN_0041d090();
                                                                  if (cVar1 == '\0') {
                                                                    cVar1 = FUN_0041d090();
                                                                    if (cVar1 == '\0') {
                                                                      cVar1 = FUN_0041d090();
                                                                      if (cVar1 == '\0') {
                                                                        cVar1 = FUN_0041d090();
                                                                        if (cVar1 == '\0') {
                                                                          cVar1 = FUN_0041d090();
                                                                          if (cVar1 == '\0') {
                                                                            cVar1 = FUN_0041d090();
                                                                            if (cVar1 == '\0') {
                                                                              cVar1 = FUN_0041d090()
                                                                              ;
                                                                              if (cVar1 == '\0') {
                                                                                cVar1 = FUN_0041d090
                                                  ();
                                                  if (cVar1 == '\0') {
                                                    cVar1 = FUN_0041d090();
                                                    if (cVar1 == '\0') {
                                                      cVar1 = FUN_0041d090();
                                                      if (cVar1 == '\0') {
                                                        cVar1 = FUN_0041d090();
                                                        if (cVar1 == '\0') {
                                                          cVar1 = FUN_0041d090();
                                                          if (cVar1 == '\0') {
                                                            cVar1 = FUN_0041d090();
                                                            if (cVar1 == '\0') {
                                                              cVar1 = FUN_0041d090();
                                                              if (cVar1 == '\0') {
                                                                cVar1 = FUN_0041d090();
                                                                if (cVar1 == '\0') {
                                                                  cVar1 = FUN_0041d090();
                                                                  if (cVar1 == '\0') {
                                                                    cVar1 = FUN_0041d090();
                                                                    if (cVar1 == '\0') {
                                                                      cVar1 = FUN_0041d090();
                                                                      if (cVar1 == '\0') {
                                                                        cVar1 = FUN_0041d090();
                                                                        if (cVar1 == '\0') {
                                                                          cVar1 = FUN_0041d090();
                                                                          if (cVar1 == '\0') {
                                                                            cVar1 = FUN_0041d090();
                                                                            if (cVar1 == '\0') {
                                                                              cVar1 = FUN_0041d090()
                                                                              ;
                                                                              if (cVar1 == '\0') {
                                                                                cVar1 = FUN_0041d090
                                                  ();
                                                  if (cVar1 == '\0') {
                                                    cVar1 = FUN_0041d090();
                                                    if (cVar1 == '\0') {
                                                      cVar1 = FUN_0041d090();
                                                      if (cVar1 == '\0') {
                                                        cVar1 = FUN_0041d090();
                                                        if (cVar1 == '\0') {
                                                          cVar1 = FUN_0041d090();
                                                          if (cVar1 == '\0') {
                                                            cVar1 = FUN_0041d090();
                                                            if (cVar1 == '\0') {
                                                              cVar1 = FUN_0041d090();
                                                              if (cVar1 == '\0') {
                                                                cVar1 = FUN_0041d090();
                                                                if (cVar1 == '\0') {
                                                                  cVar1 = FUN_0041d090();
                                                                  if (cVar1 == '\0') {
                                                                    cVar1 = FUN_0041d090();
                                                                    if (cVar1 == '\0') {
                                                                      cVar1 = FUN_0041d090();
                                                                      if (cVar1 == '\0') {
                                                                        cVar1 = FUN_0041d090();
                                                                        if (cVar1 == '\0') {
                                                                          cVar1 = FUN_0041d090();
                                                                          if (cVar1 == '\0') {
                                                                            cVar1 = FUN_0041d090();
                                                                            if (cVar1 == '\0') {
                                                                              cVar1 = FUN_0041d090()
                                                                              ;
                                                                              if (cVar1 == '\0') {
                                                                                cVar1 = FUN_0041d090
                                                  ();
                                                  if (cVar1 == '\0') {
                                                    cVar1 = FUN_0041d090();
                                                    if (cVar1 == '\0') {
                                                      cVar1 = FUN_0041d090();
                                                      if (cVar1 == '\0') {
                                                        cVar1 = FUN_0041d090();
                                                        if (cVar1 == '\0') {
                                                          cVar1 = FUN_0041d090();
                                                          if (cVar1 == '\0') {
                                                            cVar1 = FUN_0041d090();
                                                            if (cVar1 == '\0') {
                                                              cVar1 = FUN_0041d090();
                                                              if (cVar1 == '\0') {
                                                                cVar1 = FUN_0041d090();
                                                                if (cVar1 == '\0') {
                                                                  cVar1 = FUN_0041d090();
                                                                  if (cVar1 == '\0') {
                                                                    cVar1 = FUN_0041d090();
                                                                    if (cVar1 == '\0') {
                                                                      cVar1 = FUN_0041d090();
                                                                      if (cVar1 == '\0') {
                                                                        cVar1 = FUN_0041d090();
                                                                        if (cVar1 != '\0') {
                                                                          local_3c = 0xf;
                                                                          local_40 = 0;
                                                                          local_50[0] = (void *)((
                                                  uint)local_50[0] & 0xffffff00);
                                                  local_8 = 0xb;
                                                  FUN_0041cf90(local_50);
                                                  uVar3 = FUN_0043a9b0(local_50);
                                                  *(undefined4 *)(param_1 + 0x1e8) = uVar3;
                                                  FUN_0041cfe0(param_1 + 0x1ec);
                                                  FUN_0041cfe0(param_1 + 0x1ed);
                                                  local_8 = 0xffffffff;
                                                  FUN_00402850();
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041cfe0(param_1 + 0x19f);
                                                    FUN_0041cfe0(param_1 + 0x1a0);
                                                    FUN_0041d020(param_1 + 0x1a4);
                                                    FUN_0041cfe0(param_1 + 0x1a8);
                                                    FUN_0041cfe0(param_1 + 0x1a9);
                                                    FUN_0041cfe0(param_1 + 0x1aa);
                                                    FUN_0041cfe0(param_1 + 0x1ab);
                                                    FUN_0041cf90(param_1 + 0x1ac);
                                                    FUN_0041cf90(param_1 + 0x1c8);
                                                    FUN_0043c9e0(param_1 + 0x1e4);
                                                  }
                                                  }
                                                  else {
                                                    local_3c = 0xf;
                                                    local_40 = 0;
                                                    local_50[0] = (void *)((uint)local_50[0] &
                                                                          0xffffff00);
                                                    local_8 = 10;
                                                    cVar1 = FUN_0041cf90(local_50);
                                                    if (cVar1 != '\0') {
                                                      local_a0 = (undefined4 *)FUN_00487420();
                                                      pfVar8 = operator_new(0x2c);
                                                      if (pfVar8 == (float *)0x0) {
                                                        pfVar8 = (float *)0x0;
                                                      }
                                                      else {
                                                        pfVar8[6] = 2.10195e-44;
                                                        pfVar8[5] = 0.0;
                                                        *(undefined1 *)(pfVar8 + 1) = 0;
                                                      }
                                                      *pfVar8 = (float)local_a0;
                                                      puVar4 = (undefined1 *)puVar11[1];
                                                      if (puVar4 == (undefined1 *)0x0) {
                                                        puVar4 = &DAT_005a1020;
                                                      }
                                                      local_98 = pfVar8;
                                                      FUN_0040c2c0(puVar4);
                                                      cVar1 = FUN_0043c9e0(pfVar8 + 8);
                                                      if (cVar1 == '\0') {
                                                        pfVar8[8] = 0.0;
                                                      }
                                                      cVar1 = FUN_0041d020(pfVar8 + 9);
                                                      if (cVar1 == '\0') {
                                                        pfVar8[9] = 1.4013e-45;
                                                      }
                                                      cVar1 = FUN_0041cfe0(pfVar8 + 10);
                                                      if (cVar1 == '\0') {
                                                        *(undefined1 *)(pfVar8 + 10) = 1;
                                                      }
                                                      cVar1 = FUN_0041cfe0((undefined1 *)
                                                                           ((int)pfVar8 + 0x29));
                                                      if (cVar1 == '\0') {
                                                        *(undefined1 *)((int)pfVar8 + 0x29) = 1;
                                                      }
                                                      FUN_00436550();
                                                      puVar11 = local_9c;
                                                    }
                                                    local_8 = 0xffffffff;
                                                    FUN_00402850();
                                                  }
                                                  }
                                                  else {
                                                    puVar4 = (undefined1 *)puVar11[1];
                                                    if (puVar4 == (undefined1 *)0x0) {
                                                      puVar4 = &DAT_005a1020;
                                                    }
                                                    FUN_0040c2c0(puVar4);
                                                  }
                                                  }
                                                  else {
                                                    puVar4 = (undefined1 *)puVar11[1];
                                                    if (puVar4 == (undefined1 *)0x0) {
                                                      puVar4 = &DAT_005a1020;
                                                    }
                                                    FUN_0040c2c0(puVar4);
                                                  }
                                                  }
                                                  else {
                                                    puVar4 = (undefined1 *)puVar11[1];
                                                    if (puVar4 == (undefined1 *)0x0) {
                                                      puVar4 = &DAT_005a1020;
                                                    }
                                                    FUN_0040c2c0(puVar4);
                                                  }
                                                  }
                                                  else {
                                                    uVar3 = FUN_00404120();
                                                    *(undefined4 *)(param_1 + 0x294) = uVar3;
                                                  }
                                                  }
                                                  else {
                                                    uVar3 = FUN_00404120();
                                                    *(undefined4 *)(param_1 + 0x290) = uVar3;
                                                  }
                                                  }
                                                  else {
                                                    uVar3 = FUN_00404120();
                                                    *(undefined4 *)(param_1 + 0x28c) = uVar3;
                                                  }
                                                  }
                                                  else {
                                                    puVar4 = (undefined1 *)puVar11[1];
                                                    if (puVar4 == (undefined1 *)0x0) {
                                                      puVar4 = &DAT_005a1020;
                                                    }
                                                    FUN_00402aa0(puVar4);
                                                    local_8 = 9;
                                                    uVar3 = FUN_0049c410();
                                                    *(undefined4 *)(param_1 + 0x288) = uVar3;
                                                    local_8 = 0xffffffff;
                                                    FUN_00402850();
                                                  }
                                                  }
                                                  else {
                                                    puVar6 = operator_new(0x10);
                                                    if (puVar6 == (undefined4 *)0x0) {
                                                      puVar6 = (undefined4 *)0x0;
                                                    }
                                                    else {
                                                      *puVar6 = &PTR_FUN_0051ea58;
                                                      puVar6[1] = 0xffffffff;
                                                      puVar6[2] = 0;
                                                      *(byte *)(puVar6 + 3) =
                                                           *(byte *)(puVar6 + 3) & 0x81 | 1;
                                                    }
                                                    *(undefined4 **)(param_1 + 0x214) = puVar6;
                                                    cVar1 = FUN_0043c0a0(puVar6,puVar11);
                                                    if (cVar1 == '\0') {
                                                      if (*(undefined4 **)(param_1 + 0x214) !=
                                                          (undefined4 *)0x0) {
                                                        (**(code **)**(undefined4 **)
                                                                      (param_1 + 0x214))(1);
                                                      }
                                                      *(undefined4 *)(param_1 + 0x214) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19a) =
                                                         *(byte *)(param_1 + 0x19a) | 1;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) | 0x80;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) | 0x40;
                                                  }
                                                  }
                                                  else {
                                                    uVar3 = FUN_00454c20();
                                                    *(undefined4 *)(param_1 + 0x1f0) = uVar3;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) | 0x20;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) | 0x10;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) | 8;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) | 4;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) & 0xfd;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x199) =
                                                         *(byte *)(param_1 + 0x199) & 0xfe;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) & 0x7f;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) & 0xbf;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) | 0x20;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) & 0xef;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19d) =
                                                         *(byte *)(param_1 + 0x19d) | 0x10;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) | 4;
                                                    FUN_0043c9e0(param_1 + 0x174);
                                                    iVar5 = FUN_0041cf10(puVar11);
                                                    param_1 = local_90;
                                                    if (iVar5 != 0) {
                                                      *(byte *)(local_90 + 0x19d) =
                                                           *(byte *)(local_90 + 0x19d) | 8;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19d) =
                                                         *(byte *)(param_1 + 0x19d) | 4;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19d) =
                                                         *(byte *)(param_1 + 0x19d) | 2;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19d) =
                                                         *(byte *)(param_1 + 0x19d) | 1;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) & 0x7f;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) | 0x40;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) | 0x10;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) | 8;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) | 4;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) | 2;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19c) =
                                                         *(byte *)(param_1 + 0x19c) | 1;
                                                  }
                                                  }
                                                  else {
                                                    FUN_00427420(param_1 + 0x194);
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d020((int *)(param_1 + 0x184));
                                                    FUN_0041d020(param_1 + 0x188);
                                                    FUN_0041d020(param_1 + 0x18c);
                                                    FUN_0041d020(param_1 + 400);
                                                    cVar1 = FUN_0041d020(&local_a4);
                                                    if (cVar1 != '\0') {
                                                      *(int *)(param_1 + 0x184) = -local_a4;
                                                      *(int *)(param_1 + 0x188) = local_a4;
                                                    }
                                                    cVar1 = FUN_0041d020(&local_a4);
                                                    if (cVar1 != '\0') {
                                                      *(int *)(param_1 + 0x18c) = -local_a4;
                                                      *(int *)(param_1 + 400) = local_a4;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d130(param_1 + 0x180);
                                                  }
                                                  }
                                                  else {
                                                    FUN_0041d130(param_1 + 0x17c);
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19e) =
                                                         *(byte *)(param_1 + 0x19e) | 8;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19e) =
                                                         *(byte *)(param_1 + 0x19e) | 4;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19e) =
                                                         *(byte *)(param_1 + 0x19e) | 2;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19d) =
                                                         *(byte *)(param_1 + 0x19d) | 0x80;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x19d) =
                                                         *(byte *)(param_1 + 0x19d) | 0x40;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) | 2;
                                                    FUN_00402aa0(&DAT_0051b42c);
                                                    local_8 = 8;
                                                    cVar1 = FUN_0041cf90(local_50);
                                                    if (cVar1 != '\0') {
                                                      uVar3 = FUN_0043a9b0(local_50);
                                                      *(undefined4 *)(param_1 + 300) = uVar3;
                                                    }
                                                    cVar1 = FUN_0041cf90(local_50);
                                                    if (cVar1 != '\0') {
                                                      uVar3 = FUN_0043a9b0(local_50);
                                                      *(undefined4 *)(param_1 + 0x130) = uVar3;
                                                    }
                                                    cVar1 = FUN_0041cfe0(&local_89);
                                                    if (cVar1 != '\0') {
                                                      *(byte *)(param_1 + 0x19a) =
                                                           *(byte *)(param_1 + 0x19a) ^
                                                           (local_89 * '\x02' ^
                                                           *(byte *)(param_1 + 0x19a)) & 2;
                                                    }
                                                    cVar1 = FUN_0043c9e0(&local_a8);
                                                    if (cVar1 != '\0') {
                                                      *(undefined4 *)(param_1 + 0x178) = local_a8;
                                                    }
                                                    cVar1 = FUN_0041cfe0(&local_89);
                                                    if (cVar1 != '\0') {
                                                      *(byte *)(param_1 + 0x19a) =
                                                           *(byte *)(param_1 + 0x19a) ^
                                                           (local_89 * '\x04' ^
                                                           *(byte *)(param_1 + 0x19a)) & 4;
                                                    }
                                                    cVar1 = FUN_0041cfe0(&local_89);
                                                    if (cVar1 != '\0') {
                                                      *(char *)(param_1 + 0x19b) = local_89;
                                                    }
                                                    cVar1 = FUN_0041cfe0(&local_89);
                                                    if (cVar1 != '\0') {
                                                      *(byte *)(param_1 + 0x19d) =
                                                           *(byte *)(param_1 + 0x19d) ^
                                                           (local_89 << 5 ^
                                                           *(byte *)(param_1 + 0x19d)) & 0x20;
                                                    }
                                                    iVar5 = FUN_0041cf10(puVar11);
                                                    if (iVar5 != 0) {
                                                      *(byte *)(local_90 + 0x198) =
                                                           *(byte *)(local_90 + 0x198) | 8;
                                                    }
                                                    local_8 = 0xffffffff;
                                                    FUN_00402850();
                                                    param_1 = local_90;
                                                  }
                                                  }
                                                  else {
                                                    *(byte *)(param_1 + 0x198) =
                                                         *(byte *)(param_1 + 0x198) | 1;
                                                  }
                                                  }
                                                  else {
                                                    puVar6 = operator_new(0x34);
                                                    if (puVar6 == (undefined4 *)0x0) {
                                                      puVar6 = (undefined4 *)0x0;
                                                    }
                                                    else {
                                                      *puVar6 = &PTR_FUN_00523c84;
                                                      puVar6[6] = 0xf;
                                                      puVar6[5] = 0;
                                                      *(undefined1 *)(puVar6 + 1) = 0;
                                                      puVar6[8] = 0;
                                                      puVar6[9] = 0xffffffff;
                                                      puVar6[10] = 0xffffffff;
                                                      *(undefined1 *)(puVar6 + 0xb) = 0;
                                                      puVar6[0xc] = 0;
                                                    }
                                                    *(undefined4 **)(param_1 + 0x200) = puVar6;
                                                    cVar1 = FUN_0048d060();
                                                    if (cVar1 == '\0') {
                                                      if (*(undefined4 **)(param_1 + 0x200) !=
                                                          (undefined4 *)0x0) {
                                                        (**(code **)**(undefined4 **)
                                                                      (param_1 + 0x200))(1);
                                                      }
                                                      *(undefined4 *)(param_1 + 0x200) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    puVar6 = operator_new(0x28);
                                                    if (puVar6 == (undefined4 *)0x0) {
                                                      puVar6 = (undefined4 *)0x0;
                                                    }
                                                    else {
                                                      *puVar6 = &PTR_FUN_00523c74;
                                                      puVar6[1] = 0xffffffff;
                                                      puVar6[2] = 0;
                                                      puVar6[3] = 0;
                                                      puVar6[4] = 0;
                                                      puVar6[6] = 0xffffffff;
                                                      puVar6[7] = 0;
                                                      puVar6[8] = 0;
                                                      *(undefined2 *)(puVar6 + 9) = 0;
                                                      *(undefined1 *)((int)puVar6 + 0x26) = 0;
                                                    }
                                                    *(undefined4 **)(param_1 + 0x1fc) = puVar6;
                                                    cVar1 = FUN_0048ca00(puVar6);
                                                    if (cVar1 == '\0') {
                                                      if (*(undefined4 **)(param_1 + 0x1fc) !=
                                                          (undefined4 *)0x0) {
                                                        (**(code **)**(undefined4 **)
                                                                      (param_1 + 0x1fc))(1);
                                                      }
                                                      *(undefined4 *)(param_1 + 0x1fc) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    local_a0 = *(undefined4 **)(param_1 + 500);
                                                    local_9c = *(undefined4 **)(param_1 + 0x1f8);
                                                    for (iVar5 = puVar11[8]; iVar5 != 0;
                                                        iVar5 = *(int *)(iVar5 + 0x18)) {
                                                      cVar1 = FUN_0041d090();
                                                      if (cVar1 == '\0') {
                                                        cVar1 = FUN_0041d090();
                                                        if (cVar1 != '\0') {
                                                          ppuVar12 = &local_9c;
                                                          goto LAB_0048fac0;
                                                        }
                                                      }
                                                      else {
                                                        ppuVar12 = &local_a0;
LAB_0048fac0:
                                                        FUN_00427420(ppuVar12);
                                                      }
                                                      if (*(int *)(iVar5 + 0x10) == 0) break;
                                                    }
                                                    puVar6 = (undefined4 *)
                                                             cocos2d::CCPoint::CCPoint
                                                                       (local_b0,(float)local_a0,
                                                                        (float)local_9c);
                                                    *(undefined4 *)(param_1 + 500) = *puVar6;
                                                    *(undefined4 *)(param_1 + 0x1f8) = puVar6[1];
                                                  }
                                                  }
                                                  else {
                                                    local_98 = operator_new(0x10);
                                                    local_8 = 7;
                                                    if (local_98 == (float *)0x0) {
                                                      uVar3 = 0;
                                                    }
                                                    else {
                                                      uVar3 = FUN_0048e5f0();
                                                    }
                                                    local_8 = 0xffffffff;
                                                    *(undefined4 *)(param_1 + 0x210) = uVar3;
                                                    cVar1 = FUN_0048e670(uVar3);
                                                    if (cVar1 == '\0') {
                                                      if (*(undefined4 **)(param_1 + 0x210) !=
                                                          (undefined4 *)0x0) {
                                                        (**(code **)**(undefined4 **)
                                                                      (param_1 + 0x210))(1);
                                                      }
                                                      *(undefined4 *)(param_1 + 0x210) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    local_98 = operator_new(0xe4);
                                                    local_8 = 6;
                                                    if (local_98 == (float *)0x0) {
                                                      uVar3 = 0;
                                                    }
                                                    else {
                                                      uVar3 = FUN_0048d280(local_98);
                                                    }
                                                    local_8 = 0xffffffff;
                                                    *(undefined4 *)(param_1 + 0x20c) = uVar3;
                                                    cVar1 = FUN_0048d520(uVar3);
                                                    if (cVar1 == '\0') {
                                                      if (*(undefined4 **)(param_1 + 0x20c) !=
                                                          (undefined4 *)0x0) {
                                                        (**(code **)**(undefined4 **)
                                                                      (param_1 + 0x20c))(1);
                                                      }
                                                      *(undefined4 *)(param_1 + 0x20c) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    local_98 = operator_new(0xe4);
                                                    local_8 = 5;
                                                    if (local_98 == (float *)0x0) {
                                                      uVar3 = 0;
                                                    }
                                                    else {
                                                      uVar3 = FUN_0048d280(local_98);
                                                    }
                                                    local_8 = 0xffffffff;
                                                    *(undefined4 *)(param_1 + 0x208) = uVar3;
                                                    cVar1 = FUN_0048d520(uVar3);
                                                    if (cVar1 == '\0') {
                                                      if (*(undefined4 **)(param_1 + 0x208) !=
                                                          (undefined4 *)0x0) {
                                                        (**(code **)**(undefined4 **)
                                                                      (param_1 + 0x208))(1);
                                                      }
                                                      *(undefined4 *)(param_1 + 0x208) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    cVar1 = FUN_0048dd80(*(undefined4 *)
                                                                          (param_1 + 0x204),puVar11)
                                                    ;
                                                    if (cVar1 == '\0') goto LAB_00490b48;
                                                  }
                                                  }
                                                  else {
                                                    cVar1 = FUN_0041d0e0();
                                                    if (cVar1 == '\0') {
                                                      cVar1 = FUN_0041d0e0();
                                                      if (cVar1 != '\0') {
                                                        *(undefined4 *)(param_1 + 0x160) = 1;
                                                      }
                                                    }
                                                    else {
                                                      *(undefined4 *)(param_1 + 0x160) = 0;
                                                    }
                                                  }
                                                  }
                                                  else {
                                                    FUN_00427420(param_1 + 0x170);
                                                  }
                                                }
                                                else {
                                                  puVar4 = (undefined1 *)puVar11[1];
                                                  if (puVar4 == (undefined1 *)0x0) {
                                                    puVar4 = &DAT_005a1020;
                                                  }
                                                  FUN_00402aa0(puVar4);
                                                  local_8 = 4;
                                                  uVar3 = FUN_0043a9b0(local_50);
                                                  *(undefined4 *)(param_1 + 0x16c) = uVar3;
                                                  local_8 = 0xffffffff;
                                                  FUN_00402850();
                                                  cVar1 = FUN_0041cfe0(&local_91);
                                                  if (cVar1 != '\0') {
                                                    *(byte *)(param_1 + 0x19e) =
                                                         *(byte *)(param_1 + 0x19e) ^
                                                         (*(byte *)(param_1 + 0x19e) ^ local_91) & 1
                                                    ;
                                                  }
                                                }
                                              }
                                              else {
                                                FUN_00427420(param_1 + 0x168);
                                              }
                                            }
                                            else {
                                              FUN_00427420(param_1 + 0x164);
                                            }
                                          }
                                          else {
                                            FUN_00427420(param_1 + 0x15c);
                                          }
                                        }
                                        else {
                                          FUN_00427420(param_1 + 0x158);
                                        }
                                      }
                                      else {
                                        FUN_00427420(param_1 + 0x154);
                                      }
                                    }
                                    else {
                                      FUN_0041d130(param_1 + 0x150);
                                    }
                                  }
                                  else {
                                    FUN_0041d130(param_1 + 0x14c);
                                  }
                                }
                                else {
                                  FUN_0041d130(param_1 + 0x148);
                                }
                              }
                              else {
                                FUN_0041d130(param_1 + 0x144);
                              }
                            }
                            else {
                              FUN_0041d130(param_1 + 0x140);
                            }
                          }
                          else {
                            FUN_0041d130(param_1 + 0x13c);
                          }
                        }
                        else {
                          FUN_0041d130(param_1 + 0x138);
                        }
                      }
                      else {
                        FUN_0041d130(param_1 + 0x134);
                      }
                    }
                    else {
                      puVar4 = (undefined1 *)puVar11[1];
                      if (puVar4 == (undefined1 *)0x0) {
                        puVar4 = &DAT_005a1020;
                      }
                      FUN_0040c2c0(puVar4);
                    }
                  }
                  else {
                    FUN_00437710();
                    cVar1 = FUN_004045d0();
                    puVar4 = (undefined1 *)puVar11[1];
                    if (cVar1 == '\0') {
                      if (puVar4 == (undefined1 *)0x0) {
                        puVar4 = &DAT_005a1020;
                      }
                      FUN_0040c2c0(puVar4);
                      FUN_00490c20(param_1,puVar11);
                    }
                    else {
                      if (puVar4 == (undefined1 *)0x0) {
                        puVar4 = &DAT_005a1020;
                      }
                      FUN_00402aa0(puVar4);
                      local_8 = 3;
                      uVar3 = FUN_0049be60();
                      *(undefined4 *)(param_1 + 0x128) = uVar3;
                      local_8 = 0xffffffff;
                      FUN_00402850();
                      FUN_00490c20(param_1,puVar11);
                    }
                  }
                }
                else {
                  local_98 = operator_new(0x30);
                  local_8 = 2;
                  if (local_98 == (float *)0x0) {
                    uVar3 = 0;
                  }
                  else {
                    uVar3 = FUN_0048d8d0(local_98);
                  }
                  local_8 = 0xffffffff;
                  *(undefined4 *)(param_1 + 0x124) = uVar3;
                  FUN_0048d990(uVar3);
                }
              }
              else {
                puVar4 = (undefined1 *)puVar11[1];
                if (puVar4 == (undefined1 *)0x0) {
                  puVar4 = &DAT_005a1020;
                }
                FUN_0040c2c0(puVar4);
                iVar5 = FUN_0041cf10(puVar11);
                param_1 = local_90;
                if (iVar5 != 0) {
                  *(byte *)(local_90 + 0x19c) = *(byte *)(local_90 + 0x19c) | 0x20;
                }
              }
            }
            else {
              pcVar10 = (char *)puVar11[1];
              if (pcVar10 == (char *)0x0) {
                pcVar10 = &DAT_005a1020;
              }
              pcVar2 = pcVar10;
              do {
                cVar1 = *pcVar2;
                pcVar2 = pcVar2 + 1;
              } while (cVar1 != '\0');
              FUN_004029a0(pcVar10,(int)pcVar2 - (int)(pcVar10 + 1));
            }
          }
          else {
            pcVar10 = (char *)puVar11[1];
            if (pcVar10 == (char *)0x0) {
              pcVar10 = &DAT_005a1020;
            }
            pcVar2 = pcVar10;
            do {
              cVar1 = *pcVar2;
              pcVar2 = pcVar2 + 1;
            } while (cVar1 != '\0');
            FUN_004029a0(pcVar10,(int)pcVar2 - (int)(pcVar10 + 1));
          }
        }
        else {
          pcVar10 = (char *)puVar11[1];
          if (pcVar10 == (char *)0x0) {
            pcVar10 = &DAT_005a1020;
          }
          pcVar2 = pcVar10;
          do {
            cVar1 = *pcVar2;
            pcVar2 = pcVar2 + 1;
          } while (cVar1 != '\0');
          FUN_004029a0(pcVar10,(int)pcVar2 - (int)(pcVar10 + 1));
        }
      }
      else {
        do {
          if (*pcVar9 == '\0') goto LAB_0048f2cd;
          if (*pcVar9 != *pcVar2) goto LAB_0048f391;
          pcVar2 = pcVar2 + 1;
          pcVar9 = pcVar9 + 1;
        } while (pcVar2 != pcVar10);
        if (*pcVar9 != '\0') goto LAB_0048f391;
LAB_0048f2cd:
        if (*pcVar2 != '\0') goto LAB_0048f391;
        pcVar10 = (char *)puVar11[1];
        if (pcVar10 == (char *)0x0) {
          pcVar10 = &DAT_005a1020;
        }
        local_3c = 0xf;
        local_40 = 0;
        local_50[0] = (void *)((uint)local_50[0] & 0xffffff00);
        pcVar2 = pcVar10;
        do {
          cVar1 = *pcVar2;
          pcVar2 = pcVar2 + 1;
        } while (cVar1 != '\0');
        FUN_004029a0(pcVar10,(int)pcVar2 - (int)(pcVar10 + 1));
        local_8 = 0;
        uVar3 = FUN_00490b70();
        local_8 = 0xffffffff;
        *(undefined4 *)(param_1 + 8) = uVar3;
        if (0xf < local_3c) {
          operator_delete(local_50[0]);
        }
        if ((*(int *)(param_1 + 8) == 0) || (*(int *)(param_1 + 8) == 3)) {
          local_98 = operator_new(0xb4);
          local_8 = 1;
          if (local_98 == (float *)0x0) {
            local_8 = 0xffffffff;
            *(undefined4 *)(param_1 + 0x204) = 0;
          }
          else {
            uVar3 = FUN_0048dba0(local_98);
            local_8 = 0xffffffff;
            *(undefined4 *)(param_1 + 0x204) = uVar3;
          }
        }
      }
LAB_0048fda1:
    }
    local_58 = 0xf;
    local_5c = 0;
    local_6c[0] = (void *)((uint)local_6c[0] & 0xffffff00);
    FUN_004029a0("Entity_",7);
    local_8 = 0xc;
    FUN_0040c390(param_1 + 0xc,0,0xffffffff);
    FUN_0040c480(&DAT_0051d0a8,1);
    FUN_004287e0(local_34,local_6c,"DisplayName");
    local_8 = CONCAT31(local_8._1_3_,0xd);
    FUN_004d2360(&DAT_005908a8);
    ppvVar7 = (void **)FUN_004287e0(local_50,local_6c,"ShortHelp");
    if (local_34 != ppvVar7) {
      if ((void *)0xf < local_20) {
        operator_delete(local_34[0]);
      }
      local_20 = (void *)0xf;
      local_24 = (void *)0x0;
      local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
      if (ppvVar7[5] < (void *)0x10) {
        memmove(local_34,ppvVar7,(int)ppvVar7[4] + 1);
      }
      else {
        local_34[0] = *ppvVar7;
        *ppvVar7 = (void *)0x0;
      }
      local_24 = ppvVar7[4];
      local_20 = ppvVar7[5];
      ppvVar7[5] = (void *)0xf;
      ppvVar7[4] = (void *)0x0;
      *(undefined1 *)ppvVar7 = 0;
    }
    local_8 = CONCAT31(local_8._1_3_,0xd);
    if (0xf < local_3c) {
      operator_delete(local_50[0]);
    }
    FUN_004d2360(&DAT_005908a8);
    ppvVar7 = (void **)FUN_004287e0(local_50,local_6c,"DetailedHelp");
    if (local_34 != ppvVar7) {
      if ((void *)0xf < local_20) {
        operator_delete(local_34[0]);
      }
      local_20 = (void *)0xf;
      local_24 = (void *)0x0;
      local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
      if (ppvVar7[5] < (void *)0x10) {
        memmove(local_34,ppvVar7,(int)ppvVar7[4] + 1);
      }
      else {
        local_34[0] = *ppvVar7;
        *ppvVar7 = (void *)0x0;
      }
      local_24 = ppvVar7[4];
      local_20 = ppvVar7[5];
      ppvVar7[5] = (void *)0xf;
      ppvVar7[4] = (void *)0x0;
      *(undefined1 *)ppvVar7 = 0;
    }
    local_8 = CONCAT31(local_8._1_3_,0xd);
    if (0xf < local_3c) {
      operator_delete(local_50[0]);
    }
    FUN_004d2360(&DAT_005908a8);
    ppvVar7 = (void **)FUN_004287e0(local_50,local_6c,"PowerAttackDisplayName");
    if (local_34 != ppvVar7) {
      if ((void *)0xf < local_20) {
        operator_delete(local_34[0]);
      }
      local_20 = (void *)0xf;
      local_24 = (void *)0x0;
      local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
      if (ppvVar7[5] < (void *)0x10) {
        memmove(local_34,ppvVar7,(int)ppvVar7[4] + 1);
      }
      else {
        local_34[0] = *ppvVar7;
        *ppvVar7 = (void *)0x0;
      }
      local_24 = ppvVar7[4];
      local_20 = ppvVar7[5];
      ppvVar7[5] = (void *)0xf;
      ppvVar7[4] = (void *)0x0;
      *(undefined1 *)ppvVar7 = 0;
    }
    local_8 = CONCAT31(local_8._1_3_,0xd);
    if (0xf < local_3c) {
      operator_delete(local_50[0]);
    }
    FUN_004d2360(&DAT_005908a8);
    ppvVar7 = (void **)FUN_004287e0(local_50,local_6c,"AltPowerAttackDisplayName");
    if (local_34 != ppvVar7) {
      if ((void *)0xf < local_20) {
        operator_delete(local_34[0]);
      }
      local_20 = (void *)0xf;
      local_24 = (void *)0x0;
      local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
      if (ppvVar7[5] < (void *)0x10) {
        memmove(local_34,ppvVar7,(int)ppvVar7[4] + 1);
      }
      else {
        local_34[0] = *ppvVar7;
        *ppvVar7 = (void *)0x0;
      }
      local_24 = ppvVar7[4];
      local_20 = ppvVar7[5];
      ppvVar7[5] = (void *)0xf;
      ppvVar7[4] = (void *)0x0;
      *(undefined1 *)ppvVar7 = 0;
    }
    local_8 = CONCAT31(local_8._1_3_,0xd);
    if (0xf < local_3c) {
      operator_delete(local_50[0]);
    }
    FUN_004d2360(&DAT_005908a8);
    ppvVar7 = (void **)FUN_004287e0(local_88,local_6c,"ClassDisplayName");
    if (local_34 != ppvVar7) {
      if ((void *)0xf < local_20) {
        operator_delete(local_34[0]);
      }
      local_20 = (void *)0xf;
      local_24 = (void *)0x0;
      local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
      if (ppvVar7[5] < (void *)0x10) {
        memmove(local_34,ppvVar7,(int)ppvVar7[4] + 1);
      }
      else {
        local_34[0] = *ppvVar7;
        *ppvVar7 = (void *)0x0;
      }
      local_24 = ppvVar7[4];
      local_20 = ppvVar7[5];
      ppvVar7[5] = (void *)0xf;
      ppvVar7[4] = (void *)0x0;
      *(undefined1 *)ppvVar7 = 0;
    }
    local_8 = CONCAT31(local_8._1_3_,0xd);
    if (0xf < local_74) {
      operator_delete(local_88[0]);
    }
    FUN_004d2360(&DAT_005908a8);
    if ((void *)0xf < local_20) {
      operator_delete(local_34[0]);
    }
    local_20 = (void *)0xf;
    local_24 = (void *)0x0;
    local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
    if (0xf < local_58) {
      operator_delete(local_6c[0]);
    }
  }
LAB_00490b48:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_18 ^ (uint)&stack0xfffffffc);
  return;
}



// ================= 00454c20 FUN_00454c20 =================

int FUN_00454c20(void)

{
  int iVar1;
  char *unaff_ESI;
  
  iVar1 = _stricmp(unaff_ESI,"InTileChest");
  if (iVar1 == 0) {
    return 0;
  }
  iVar1 = _stricmp(unaff_ESI,"OnTileRack");
  if (iVar1 == 0) {
    return 1;
  }
  iVar1 = _stricmp(unaff_ESI,"DeployedToGameBoard");
  if (iVar1 == 0) {
    return 2;
  }
  iVar1 = _stricmp(unaff_ESI,"CandidateDeployment");
  if (iVar1 == 0) {
    return 3;
  }
  iVar1 = _stricmp(unaff_ESI,"CandidateMovement");
  if (iVar1 == 0) {
    return 4;
  }
  iVar1 = _stricmp(unaff_ESI,"CandidateAttack");
  if (iVar1 == 0) {
    return 5;
  }
  iVar1 = _stricmp(unaff_ESI,"CandidateEquip");
  if (iVar1 == 0) {
    return 6;
  }
  iVar1 = _stricmp(unaff_ESI,"Equipped");
  if (iVar1 == 0) {
    return 7;
  }
  iVar1 = _stricmp(unaff_ESI,"Moving");
  if (iVar1 == 0) {
    return 8;
  }
  iVar1 = _stricmp(unaff_ESI,"KnockedOut");
  if (iVar1 == 0) {
    return 9;
  }
  iVar1 = _stricmp(unaff_ESI,"Dead");
  return (-(uint)(iVar1 != 0) & 0xfffffff5) + 10;
}



// ================= 00426f70 FUN_00426f70 =================

int FUN_00426f70(void)

{
  int iVar1;
  char *unaff_ESI;
  
  iVar1 = _stricmp(unaff_ESI,"Power");
  if (iVar1 == 0) {
    return 0;
  }
  iVar1 = _stricmp(unaff_ESI,"KnockedOut");
  if (iVar1 == 0) {
    return 1;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquarePower");
  if (iVar1 == 0) {
    return 2;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquareDefense");
  if (iVar1 == 0) {
    return 3;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquareVictoryDamageSubtract");
  if (iVar1 == 0) {
    return 4;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquareVictoryDamageAdd");
  if (iVar1 == 0) {
    return 5;
  }
  iVar1 = _stricmp(unaff_ESI,"Weaken");
  if (iVar1 == 0) {
    return 6;
  }
  iVar1 = _stricmp(unaff_ESI,"Shields");
  if (iVar1 == 0) {
    return 7;
  }
  iVar1 = _stricmp(unaff_ESI,"PowerSmall");
  if (iVar1 == 0) {
    return 8;
  }
  iVar1 = _stricmp(unaff_ESI,"SpottingBuff");
  if (iVar1 == 0) {
    return 9;
  }
  iVar1 = _stricmp(unaff_ESI,"Beer");
  if (iVar1 == 0) {
    return 10;
  }
  iVar1 = _stricmp(unaff_ESI,"Bloodrage");
  if (iVar1 == 0) {
    return 0xb;
  }
  iVar1 = _stricmp(unaff_ESI,"ArmorDebuff");
  if (iVar1 == 0) {
    return 0xc;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquareCrystalSpikes");
  if (iVar1 == 0) {
    return 0xd;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquareResist");
  if (iVar1 == 0) {
    return 0xe;
  }
  iVar1 = _stricmp(unaff_ESI,"Defiance");
  if (iVar1 == 0) {
    return 0xf;
  }
  iVar1 = _stricmp(unaff_ESI,"UberchargeInvincibility");
  if (iVar1 == 0) {
    return 0x10;
  }
  iVar1 = _stricmp(unaff_ESI,"JarateDebuff");
  if (iVar1 == 0) {
    return 0x11;
  }
  iVar1 = _stricmp(unaff_ESI,"Ubercharge");
  if (iVar1 == 0) {
    return 0x12;
  }
  iVar1 = _stricmp(unaff_ESI,"Highlight");
  if (iVar1 == 0) {
    return 0x13;
  }
  iVar1 = _stricmp(unaff_ESI,"SpeedLines");
  if (iVar1 == 0) {
    return 0x14;
  }
  iVar1 = _stricmp(unaff_ESI,"PoisonerDebuff");
  if (iVar1 == 0) {
    return 0x15;
  }
  iVar1 = _stricmp(unaff_ESI,"SwordGirlDebuff");
  if (iVar1 == 0) {
    return 0x16;
  }
  iVar1 = _stricmp(unaff_ESI,"MonkDebuff");
  if (iVar1 == 0) {
    return 0x17;
  }
  iVar1 = _stricmp(unaff_ESI,"PremiumSquareSpeed");
  if (iVar1 == 0) {
    return 0x18;
  }
  iVar1 = _stricmp(unaff_ESI,"ComboDebuff");
  if (iVar1 == 0) {
    return 0x19;
  }
  iVar1 = _stricmp(unaff_ESI,"ComboPotionAura");
  return (-(uint)(iVar1 != 0) & 0xffffffe5) + 0x1a;
}



