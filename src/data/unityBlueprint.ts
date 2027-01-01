export interface BlueprintSection {
  id: string;
  label: string;
  filename?: string;
  content: string;
}

export const UNITY_BLUEPRINT_SECTIONS: BlueprintSection[] = [
  {
    id: 'structure',
    label: 'Folder Structure',
    content: `Assets/
├── Art/
│   ├── Characters/
│   │   ├── Nemo_Corgi/        (Rigged FBX + PlushFur_Lit.mat)
│   │   ├── Macchiato_Cat/     (Tabby fur + collar bell)
│   │   ├── Otta_Otter/        (Cream-brown plush gradient)
│   │   ├── Coco_Croc/         (Glasses + gold chain + spikes)
│   │   ├── Carrot_Bunny/
│   │   └── Harry_Duck/
│   ├── Arenas/
│   │   ├── BrokenArrow_BomberWing/  (Wing, bubble cockpit, twin props, clouds)
│   │   └── Typhoon_SubmarineDeck/   (Riveted hull, yellow rails, missile hatch, ocean)
│   └── Weapons/
│       └── Prefabs/ (Lollipop, FryingPan, Shovel, Racket, Hammer1000T, Plunger,
│                     Taser, Nunchucks, Boomerang, Bat, Crossbow, Bomb)
├── Prefabs/
│   ├── PlayerActiveRagdoll.prefab
│   ├── BotActiveRagdoll.prefab
│   └── FX/ (DizzyStars.prefab, ImpactPuff.prefab, ExplosionVFX.prefab)
├── Scripts/
│   ├── Ragdoll/
│   │   ├── ActiveRagdollController.cs
│   │   └── ConfigurableJointHelper.cs
│   ├── Combat/
│   │   ├── GrabAndCombatSystem.cs
│   │   └── VelocityDamageAndKO.cs
│   ├── Arena/
│   │   ├── ArenaHazard.cs
│   │   ├── IceSurfaceZone.cs
│   │   └── PhysicsWeapon.cs
│   ├── AI/
│   │   └── BotBrainController.cs
│   ├── Networking/
│   │   ├── PlayerInputPacket.cs
│   │   └── NetworkRagdollSync.cs (FishNet / NGO)
│   └── Core/
│       ├── GameManager.cs
│       └── DynamicPartyCamera.cs
└── PhysicsMaterials/
    ├── PlushBody.physicMaterial  (Dynamic: 0.65, Static: 0.70, Bounce: 0.15)
    ├── ArenaDeck.physicMaterial  (Dynamic: 0.85, Static: 0.90, Bounce: 0.05)
    └── IcePatch.physicMaterial   (Dynamic: 0.10, Static: 0.12, Bounce: 0.00)`,
  },
  {
    id: 'setup',
    label: 'Physics Setup',
    content: `UNITY 6 PHYSICS SETUP (STABLE, ZERO-EXPLOSION ACTIVE RAGDOLL)

1. Project Settings -> Physics:
   - Gravity: (0, -24, 0)         // Snappier cartoon arcs
   - Fixed Timestep: 0.0166667    // 60 Hz deterministic tick
   - Default Solver Iterations: 12
   - Default Solver Velocity Iterations: 4
   - Auto Sync Transforms: OFF

2. Collision Layers Matrix (disable self-collision inside RagdollSelf):
   - Layer 6: RagdollSelf   (Ignore RagdollSelf vs RagdollSelf EXCEPT opposing players!)
   - Layer 7: ArenaGround   (Collides with Ragdoll, Weapons)
   - Layer 8: Weapons       (Collides with ArenaGround, Ragdoll, Weapons)
   - Layer 9: GrabSensor    (Trigger only)
   Tip: In Awake(), loop all Collider pairs inside the SAME character prefab
        and call Physics.IgnoreCollision(a, b, true) to kill jitter completely.

3. Exact Bone Rigidbody Masses (Total = 42.5 kg):
   - Hips (Root)     : mass = 12.0 | drag = 1.2 | angularDrag = 3.0
   - Spine / Chest   : mass =  8.5 | drag = 1.0 | angularDrag = 3.0
   - Head            : mass =  4.5 | drag = 0.8 | angularDrag = 2.5
   - UpperArm (L/R)  : mass =  2.0 | drag = 0.6 | angularDrag = 2.0
   - Forearm/Hand    : mass =  1.8 | drag = 0.5 | angularDrag = 1.5
   - Thigh (L/R)     : mass =  3.2 | drag = 0.8 | angularDrag = 2.5
   - Calf/Foot (L/R) : mass =  2.2 | drag = 1.0 | angularDrag = 2.0

4. ConfigurableJoint Angular Drives (Target Rig Matching):
   - Rotation Drive Mode: Slerp
   - Hips / Spine : Spring = 900  | Damper = 65 | MaxForce = 4500
   - Head         : Spring = 450  | Damper = 35 | MaxForce = 2000
   - Arms         : Spring = 320  | Damper = 24 | MaxForce = 1500
   - Legs         : Spring = 600  | Damper = 45 | MaxForce = 3000
   - Projection   : PositionOnly | ProjectionDistance = 0.12
   - Preprocessing: OFF (reduces spring snap on high-speed bomb hits)`,
  },
  {
    id: 'ragdoll',
    label: 'ActiveRagdollController.cs',
    filename: 'ActiveRagdollController.cs',
    content: `using UnityEngine;

public struct PartyInput
{
    public Vector2 move;
    public bool sprint;
    public bool jumpPressed;
    public bool grabLeft;
    public bool grabRight;
    public bool punchPressed;
    public bool headbuttPressed;
    public bool dropkickPressed;
}

/// <summary>
/// Dual-Rig Active Ragdoll Controller:
/// Invisible Target Rig plays animations; visible Physical Rig matches local
/// bone rotations via ConfigurableJoint Slerp drives every FixedUpdate.
/// </summary>
public class ActiveRagdollController : MonoBehaviour
{
    [System.Serializable]
    public class JointBonePair
    {
        public ConfigurableJoint joint;
        public Transform targetBone;
        public float baseSpring = 450f;
        public float baseDamper = 35f;
        [HideInInspector] public Quaternion initialLocalRotation;
    }

    [Header("Dual Rig")]
    public Rigidbody hipsRb;
    public Rigidbody chestRb;
    public Animator targetAnimator;
    public JointBonePair[] bonePairs;

    [Header("Movement & Balance")]
    public float moveForce = 520f;
    public float sprintMultiplier = 1.38f;
    public float jumpImpulse = 135f;
    public float uprightTorque = 680f;
    public float uprightDamping = 42f;
    public LayerMask groundMask;

    [Range(0f, 1f)] public float balanceMultiplier = 1f;
    public bool IsGrounded { get; private set; }
    public bool OnIce { get; set; }
    public bool IsKO { get; set; }

    private PartyInput _input;
    private float _dropkickTimer;
    private Camera _cam;

    private void Awake()
    {
        _cam = Camera.main;
        // Disable self-collision between own ragdoll limbs to eliminate jitter
        var cols = GetComponentsInChildren<Collider>();
        for (int i = 0; i < cols.Length; i++)
            for (int j = i + 1; j < cols.Length; j++)
                Physics.IgnoreCollision(cols[i], cols[j], true);

        foreach (var pair in bonePairs)
        {
            if (pair.joint == null || pair.targetBone == null) continue;
            pair.initialLocalRotation = pair.targetBone.localRotation;
            pair.joint.rotationDriveMode = RotationDriveMode.Slerp;
        }
    }

    public void SetInput(PartyInput input) => _input = input;

    private void FixedUpdate()
    {
        IsGrounded = Physics.SphereCast(
            hipsRb.position + Vector3.up * 0.2f, 0.35f,
            Vector3.down, out _, 0.92f, groundMask);

        if (_dropkickTimer > 0f) _dropkickTimer -= Time.fixedDeltaTime;

        float effectiveBalance = IsKO ? 0f : balanceMultiplier;
        if (_dropkickTimer > 0f) effectiveBalance *= 0.18f;
        if (OnIce) effectiveBalance *= 0.52f;

        ApplyJointDriveMatching(effectiveBalance);
        if (IsKO) return;

        ApplyUprightTorque(hipsRb, effectiveBalance);
        ApplyUprightTorque(chestRb, effectiveBalance * 0.85f);
        ApplyMovement();
    }

    private void ApplyJointDriveMatching(float springScale)
    {
        foreach (var pair in bonePairs)
        {
            if (pair.joint == null || pair.targetBone == null) continue;

            // Convert animated local bone delta to ConfigurableJoint targetRotation
            Quaternion targetLocal = pair.targetBone.localRotation;
            pair.joint.targetRotation =
                Quaternion.Inverse(targetLocal) * pair.initialLocalRotation;

            JointDrive slerp = pair.joint.slerpDrive;
            slerp.positionSpring = pair.baseSpring * springScale;
            slerp.positionDamper = pair.baseDamper * Mathf.Max(0.15f, springScale);
            pair.joint.slerpDrive = slerp;
        }
    }

    private void ApplyUprightTorque(Rigidbody rb, float scale)
    {
        Vector3 tiltAxis = Vector3.Cross(rb.transform.up, Vector3.up);
        rb.AddTorque(tiltAxis * (uprightTorque * scale), ForceMode.Force);
        rb.AddTorque(-rb.angularVelocity * (uprightDamping * scale), ForceMode.Force);
    }

    private void ApplyMovement()
    {
        Vector3 camFwd = _cam ? Vector3.ProjectOnPlane(_cam.transform.forward, Vector3.up).normalized : Vector3.forward;
        Vector3 camRight = _cam ? Vector3.ProjectOnPlane(_cam.transform.right, Vector3.up).normalized : Vector3.right;
        Vector3 wishDir = (camFwd * _input.move.y + camRight * _input.move.x).normalized;

        float grip = OnIce ? 0.35f : 1f;
        float speedMult = _input.sprint ? sprintMultiplier : 1f;
        hipsRb.AddForce(wishDir * (moveForce * speedMult * grip), ForceMode.Force);

        if (wishDir.sqrMagnitude > 0.04f)
        {
            Quaternion facing = Quaternion.LookRotation(wishDir, Vector3.up);
            hipsRb.MoveRotation(Quaternion.Slerp(hipsRb.rotation, facing, Time.fixedDeltaTime * 9f));
            // Exaggerated forward lean while sprinting
            if (_input.sprint)
                chestRb.AddForce(wishDir * 85f, ForceMode.Force);
        }

        if (targetAnimator != null)
            targetAnimator.SetFloat("Speed", wishDir.magnitude * speedMult);

        if (_input.jumpPressed && IsGrounded)
            hipsRb.AddForce(Vector3.up * jumpImpulse, ForceMode.Impulse);

        if (_input.dropkickPressed && _dropkickTimer <= 0f)
        {
            _dropkickTimer = 0.5f;
            Vector3 launchDir = wishDir.sqrMagnitude > 0.01f ? wishDir : hipsRb.transform.forward;
            hipsRb.AddForce(launchDir * 240f + Vector3.up * 115f, ForceMode.Impulse);
        }
    }
}`,
  },
  {
    id: 'combat',
    label: 'Grab & KO Systems',
    filename: 'GrabAndCombatSystem.cs / VelocityDamageAndKO.cs',
    content: `using UnityEngine;
using System.Collections;

public class GrabAndCombatSystem : MonoBehaviour
{
    public ActiveRagdollController ragdoll;
    public Rigidbody leftHandRb;
    public Rigidbody rightHandRb;
    public Rigidbody headRb;

    [Header("Stamina")]
    public float maxStamina = 100f;
    public float currentStamina = 100f;
    public float grabDrainPerSec = 24f;
    public float regenPerSec = 28f;
    public bool Exhausted { get; private set; }

    [Header("Grab Settings")]
    public float grabRadius = 0.42f;
    public float grabBreakForce = 950f;
    public float throwImpulse = 210f;

    private FixedJoint _leftJoint;
    private FixedJoint _rightJoint;

    private void FixedUpdate()
    {
        bool holding = _leftJoint != null || _rightJoint != null;
        if (holding && !Exhausted)
        {
            currentStamina = Mathf.Max(0f, currentStamina - grabDrainPerSec * Time.fixedDeltaTime);
            if (currentStamina <= 0f)
            {
                Exhausted = true;
                ReleaseAll();
            }
        }
        else
        {
            currentStamina = Mathf.Min(maxStamina, currentStamina + regenPerSec * Time.fixedDeltaTime);
            if (Exhausted && currentStamina >= maxStamina * 0.28f) Exhausted = false;
        }
    }

    public void TryGrab(bool isLeft)
    {
        if (Exhausted || ragdoll.IsKO) return;
        Rigidbody hand = isLeft ? leftHandRb : rightHandRb;
        if ((isLeft && _leftJoint != null) || (!isLeft && _rightJoint != null)) return;

        Collider[] hits = Physics.OverlapSphere(hand.position, grabRadius);
        foreach (var col in hits)
        {
            if (col.attachedRigidbody == null || col.attachedRigidbody.transform.root == transform) continue;
            var joint = hand.gameObject.AddComponent<FixedJoint>();
            joint.connectedBody = col.attachedRigidbody;
            joint.breakForce = grabBreakForce;
            if (isLeft) _leftJoint = joint; else _rightJoint = joint;
            return;
        }
    }

    public void ReleaseAndThrow(bool isLeft, Vector3 throwDir)
    {
        FixedJoint j = isLeft ? _leftJoint : _rightJoint;
        if (j == null) return;
        if (j.connectedBody != null)
            j.connectedBody.AddForce((throwDir.normalized + Vector3.up * 0.65f) * throwImpulse, ForceMode.Impulse);
        Destroy(j);
        if (isLeft) _leftJoint = null; else _rightJoint = null;
    }

    public void ReleaseAll()
    {
        if (_leftJoint) Destroy(_leftJoint);
        if (_rightJoint) Destroy(_rightJoint);
        _leftJoint = _rightJoint = null;
    }

    public void Punch(bool rightHand)
    {
        if (ragdoll.IsKO || currentStamina < 10f) return;
        currentStamina -= 10f;
        Rigidbody hand = rightHand ? rightHandRb : leftHandRb;
        hand.AddForce(ragdoll.hipsRb.transform.forward * 175f, ForceMode.Impulse);
    }

    public void Headbutt()
    {
        if (ragdoll.IsKO || currentStamina < 16f) return;
        currentStamina -= 16f;
        headRb.AddForce(ragdoll.hipsRb.transform.forward * 210f, ForceMode.Impulse);
    }
}

public class VelocityDamageAndKO : MonoBehaviour
{
    public ActiveRagdollController ragdoll;
    public GameObject dizzyStarsVfx;
    public float hp = 100f;
    public float minImpactSpeed = 6.5f;

    private Coroutine _koRoutine;

    public void RegisterImpact(float relativeSpeed, float weaponMultiplier = 1f)
    {
        if (relativeSpeed < minImpactSpeed) return;
        float dmg = (relativeSpeed - minImpactSpeed * 0.5f) * 3.1f * weaponMultiplier;
        hp = Mathf.Max(0f, hp - dmg);

        float koChance = Mathf.Clamp01((relativeSpeed / 16f) * 0.45f + (1f - hp / 100f) * 0.5f);
        if (hp <= 0f || Random.value < koChance)
        {
            float duration = Mathf.Clamp(1.5f + koChance * 2.2f, 1.5f, 4.0f);
            SetKnockout(duration);
        }
    }

    public void SetKnockout(float duration)
    {
        if (_koRoutine != null) StopCoroutine(_koRoutine);
        _koRoutine = StartCoroutine(KnockoutRoutine(duration));
    }

    private IEnumerator KnockoutRoutine(float duration)
    {
        ragdoll.IsKO = true;
        if (dizzyStarsVfx) dizzyStarsVfx.SetActive(true);
        GameManager.Instance?.TriggerHitstop(0.055f);

        yield return new WaitForSeconds(duration);

        // Gradually restore upright balance spring so animal flops back up
        float elapsed = 0f;
        ragdoll.IsKO = false;
        while (elapsed < 0.75f)
        {
            elapsed += Time.deltaTime;
            ragdoll.balanceMultiplier = Mathf.Lerp(0.15f, 1f, elapsed / 0.75f);
            yield return null;
        }
        hp = Mathf.Max(hp, 40f);
        ragdoll.balanceMultiplier = 1f;
        if (dizzyStarsVfx) dizzyStarsVfx.SetActive(false);
    }
}`,
  },
  {
    id: 'arena',
    label: 'Hazards & GameManager',
    filename: 'ArenaHazard.cs / PhysicsWeapon.cs / GameManager.cs',
    content: `using UnityEngine;
using System.Collections;
using System.Collections.Generic;

public class ArenaHazard : MonoBehaviour
{
    public Transform shrinkingRing;
    public float shrinkDelay = 42f;
    public float shrinkDuration = 35f;
    public float killY = -4.5f;

    private float _elapsed;

    private void Update()
    {
        _elapsed += Time.deltaTime;
        if (shrinkingRing != null && _elapsed > shrinkDelay)
        {
            float t = Mathf.Clamp01((_elapsed - shrinkDelay) / shrinkDuration);
            float scale = Mathf.Lerp(1f, 0.35f, t);
            shrinkingRing.localScale = new Vector3(scale, 1f, scale);
        }
    }
}

public class PhysicsWeapon : MonoBehaviour
{
    public string weaponName = "FryingPan";
    public float damageMultiplier = 1.75f;
    public bool isBomb;
    public float bombFuse = 3.5f;
    public float blastRadius = 5.2f;
    public float blastForce = 680f;

    private void OnCollisionEnter(Collision col)
    {
        float relSpeed = col.relativeVelocity.magnitude;
        var ko = col.collider.GetComponentInParent<VelocityDamageAndKO>();
        if (ko != null) ko.RegisterImpact(relSpeed, damageMultiplier);
    }

    public void LightFuse()
    {
        if (isBomb) StartCoroutine(ExplodeRoutine());
    }

    private IEnumerator ExplodeRoutine()
    {
        yield return new WaitForSeconds(bombFuse);
        Collider[] hits = Physics.OverlapSphere(transform.position, blastRadius);
        foreach (var h in hits)
        {
            if (h.attachedRigidbody != null)
                h.attachedRigidbody.AddExplosionForce(blastForce, transform.position, blastRadius, 1.4f, ForceMode.Impulse);
            var ko = h.GetComponentInParent<VelocityDamageAndKO>();
            if (ko != null) ko.SetKnockout(2.2f);
        }
        Destroy(gameObject);
    }
}

public class GameManager : MonoBehaviour
{
    public static GameManager Instance { get; private set; }
    public int roundsToWin = 2; // Best of 3
    public List<ActiveRagdollController> players = new();

    private void Awake() => Instance = this;

    public void TriggerHitstop(float realSeconds)
    {
        StartCoroutine(HitstopRoutine(realSeconds));
    }

    private IEnumerator HitstopRoutine(float realSeconds)
    {
        Time.timeScale = 0.08f;
        yield return new WaitForSecondsRealtime(realSeconds);
        Time.timeScale = 1f;
    }
}`,
  },
  {
    id: 'tuning',
    label: 'Tuning Checklist',
    content: `ACTIVE RAGDOLL "FUNNY WOBBLE FEEL" CHECKLIST

[ ] 1. Drop ragdoll onto flat deck with zero input:
       Hips should settle cleanly within 0.3s — no vibrating, exploding, or sinking.
[ ] 2. Sprint in tight circles:
       Chest should lean forward slightly and arms trail lazily by 10-20 degrees.
[ ] 3. Hit Ice Zone (Broken Arrow frost patch / Typhoon missile deck):
       balanceMultiplier drops to ~0.52 and feet slide noticeably on quick turns.
[ ] 4. Dropkick test:
       Launching horizontally disables upright torque for ~0.5s so character
       cartwheels/flops hilariously across the wing on impact.
[ ] 5. Frying Pan & 1000T Hammer test:
       Light bump deals zero damage; full swing triggers 0.055s hitstop,
       white emissive flash, spinning dizzy stars, and full limp KO ragdoll.
[ ] 6. Grab & Exhaustion test:
       Holding an enemy drains stamina to 0 and automatically breaks FixedJoint.
[ ] 7. Network Readiness:
       Keep server-authoritative FixedUpdate ticking at 60Hz. Clients send only
       compressed PartyInput packets (move byte2 + bitmask flags = 5 bytes/tick).
       Sync hip pos/rot/vel + state flags (isKO, isGrabbing, stamina) with Hermite
       interpolation so limbs wobble locally without rubber-banding!`,
  },
];
