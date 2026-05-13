/* =========================================================
   A40 K8s Lab — guided tour content
   Each entry maps to a page filename. The script picks the
   matching tour at runtime based on location.pathname.
   ========================================================= */
window.A40_TOURS = {

  /* ---------------------------------------------------- */
  'index.html': {
    intro: {
      title: 'Welcome — let me walk you through this lab.',
      context: 'This site is a build guide for a small Kubernetes + KubeVirt cluster on three HPE DL380 Gen10 Plus servers, each with two NVIDIA A40 GPUs. The tour will pause on every section and ask a few questions so the material sticks.',
      questions: [
        'What three hardware components make up this lab?',
        'Why might someone want both containers and VMs on the same cluster?',
      ],
    },
    sections: [
      { id: 'hardware-glance', title: 'Your hardware at a glance', context: 'Four headline numbers: 3 nodes, 6 GPUs, ~224 TFLOPS FP32, and KubeVirt as the virtualization layer.',
        questions: [
          'How much GPU memory is available across the whole cluster?',
          'If a single A40 does 37.4 TF FP32, where does 224 TFLOPS come from?',
          'Why is KubeVirt mentioned alongside containers, not instead of them?',
        ] },
      { id: 'what-this-covers', title: 'What this site covers', context: 'Each card is a chapter. Read them in order if you are building from scratch.',
        questions: [
          'Which chapter would you read first if you only cared about running models, not hardware?',
          'Why is "Node Density" a separate chapter from "Cluster Architecture"?',
        ] },
      { id: 'build-plan', title: 'The 30-second build plan', context: 'An ASCII diagram showing the target topology: 3 hyperconverged nodes, kube-vip VIP, Cilium+Multus networking, Rook-Ceph storage, NVIDIA GPU Operator, and KubeVirt.',
        questions: [
          'What does the "kube-vip VIP" line provide that individual node IPs can not?',
          'Why is storage drawn at the cluster level instead of per-node?',
          'Why are control plane and worker roles drawn on every node?',
        ] },
      { id: 'reading-order', title: 'Suggested reading order', context: 'A linear sequence: A40 → Architecture → HA → Node Density → GPU Usage.',
        questions: [
          'Why might it matter to read about the A40 specifically before reading about K8s GPU scheduling?',
          'Which two chapters could you swap without losing the thread?',
        ] },
    ],
  },

  /* ---------------------------------------------------- */
  'a40.html': {
    intro: {
      title: 'Meet the NVIDIA A40.',
      context: 'The A40 is NVIDIA\'s professional Ampere card built for data-center virtualization and mixed AI / graphics work. We\'ll walk through what makes it different, what it is good at, and how it differs from cousins like the A100 and L40.',
      questions: [
        'Why is "professional" data-center hardware different from a consumer RTX card with similar silicon?',
        'What problem does ECC memory solve that GDDR6 in a gaming card does not?',
      ],
    },
    sections: [
      { id: 'what', title: 'What is the A40?', context: 'Built on the GA102 Ampere die — same family as the RTX 3090 and A6000 — but with ECC GDDR6, passive cooling, and vGPU support added.',
        questions: [
          'What is the practical implication of "passively cooled" for the host server?',
          'Which two features of the A40 are absent on the A100?',
          'Why might "no NVLink" matter for two-GPU training jobs?',
        ] },
      { id: 'specs', title: 'Key specifications', context: '48 GB GDDR6 ECC, 10752 CUDA cores, 336 Tensor cores, PCIe Gen4 x16, 300 W TGP.',
        questions: [
          'Why does the section warn about the EPS-style 8-pin power connector?',
          'How does the 696 GB/s memory bandwidth compare to the A100\'s 2039 GB/s, and what workloads notice the difference?',
          'What does "passive cooling" require from the host BIOS / fan profile?',
        ] },
      { id: 'perf', title: 'Performance numbers', context: 'FP64 is weak, FP32 and Tensor performance are strong, and sparsity can roughly double Tensor throughput.',
        questions: [
          'Which precision delivers the largest TFLOPS jump on the A40?',
          'Why is FP64 only ~0.58 TFLOPS — what does that imply about HPC workloads?',
          'How would you decide between FP16 and BF16 on this card?',
        ] },
      { id: 'vs', title: 'A40 vs A100 vs A6000 vs L40', context: 'Comparison table across architecture, memory, bandwidth, Tensor performance, RT cores, MIG, vGPU, and cooling.',
        questions: [
          'For a workload bound by memory bandwidth, which card wins and why?',
          'Why is the A40 the only choice if you need RT cores AND vGPU AND ECC?',
          'What does "no MIG on A40" cost you compared to an A100?',
        ] },
      { id: 'workloads', title: 'What is the A40 good at?', context: 'Strongest fits: training, inference, VDI, rendering, mixed labs. Weak spots: FP64, large-batch HBM-bound transformer pretraining.',
        questions: [
          'What size of LLM fine-tuning fits comfortably on one A40?',
          'Why is the A40 ideal for VDI specifically?',
          'Which workload listed would you NOT run on an A40?',
        ] },
      { id: 'sharing', title: 'GPU sharing modes', context: 'Exclusive, time-slicing, MPS, vGPU. MIG is not supported on A40.',
        questions: [
          'Which sharing mode requires a license?',
          'Which mode gives hardware-level memory isolation between tenants?',
          'When would time-slicing be wrong (and you should use vGPU instead)?',
        ] },
      { id: 'host', title: 'Host requirements (DL380 Gen10+)', context: 'Riser kit, high-perf fans/heatsinks, 1600W PSU, BIOS settings (VT-d, SR-IOV, Above 4G), kernel cmdline (intel_iommu=on iommu=pt).',
        questions: [
          'Why does the section warn against installing an A40 with stock heatsinks?',
          'Which BIOS option do you only need to enable if you plan to do vGPU?',
          'What command verifies the host actually sees both A40s?',
        ] },
    ],
  },

  /* ---------------------------------------------------- */
  'architecture.html': {
    intro: {
      title: 'Lay the foundation: cluster architecture.',
      context: 'This chapter is the "where does every piece go?" overview — node roles, networking, storage, OS, K8s distro, KubeVirt, plus a bootstrap checklist.',
      questions: [
        'What does "hyperconverged" mean in this 3-node context?',
        'Why would anyone ever choose a NON-hyperconverged layout?',
      ],
    },
    sections: [
      { id: 'topology', title: 'Reference topology', context: 'A single ASCII diagram showing all 3 nodes running control plane + workers + Ceph OSDs + KubeVirt, connected by a kube-vip VIP.',
        questions: [
          'How many physical NICs per node does the diagram assume?',
          'Why is the 1 GbE iLO link kept separate from cluster traffic?',
          'What component would die if you accidentally put the iLO interface in bond0?',
        ] },
      { id: 'nodes', title: 'Node roles & sizing', context: 'Every node is control plane + worker. Reserved CPU/memory for kube and system processes. NVMe split between OS and Ceph OSDs.',
        questions: [
          'Why are the OS disks separate from the Ceph OSD disks?',
          'What is the point of --kube-reserved and --system-reserved?',
          'Why does the section mention Topology Manager for GPU workloads?',
        ] },
      { id: 'network', title: 'Networking (CNI + Multus)', context: 'Cilium for the pod network with kube-proxy replacement, plus Multus so KubeVirt VMs can attach to additional VLAN bridges or SR-IOV.',
        questions: [
          'Why install Multus alongside Cilium instead of using only Cilium?',
          'Which networking layer does Hubble observe?',
          'When would a KubeVirt VM need a NetworkAttachmentDefinition?',
        ] },
      { id: 'os', title: 'OS & kernel choices', context: 'Ubuntu 22.04 / Rocky 9 / SLES 15. Required kernel cmdline (intel_iommu=on, iommu=pt), nouveau blacklist, swap off.',
        questions: [
          'Why must nouveau be blacklisted before installing the NVIDIA driver?',
          'What does intel_iommu=on actually enable?',
          'Why must kubelet run with swap off?',
        ] },
      { id: 'k8s', title: 'Kubernetes distribution & installation', context: 'Options: kubeadm, RKE2, k0s, OpenShift. A worked example of kubeadm + kube-vip HA control plane.',
        questions: [
          'Why specify a controlPlaneEndpoint in the kubeadm config?',
          'What does removing the control-plane taint enable?',
          'Why does the kubelet config set cpuManagerPolicy: static?',
        ] },
      { id: 'storage', title: 'Storage layer', context: 'Rook-Ceph providing block (RBD), file (CephFS), and object (RGW), with 3x replication across nodes. Mentions Longhorn / OpenEBS / NFS as alternatives.',
        questions: [
          'Why is 3x replication tied so closely to having 3 physical nodes?',
          'Which storage profile would you use for shared model weights, and why?',
          'When would Longhorn be a better choice than Rook-Ceph?',
        ] },
      { id: 'kubevirt', title: 'KubeVirt & CDI', context: 'KubeVirt runs KVM VMs as K8s objects; CDI manages VM disk images. Feature gates enabled: LiveMigration, GPU, HostDevices.',
        questions: [
          'Why is CDI necessary in addition to KubeVirt?',
          'What does the LiveMigration feature gate let you do?',
          'When would you run something as a VM instead of a container?',
        ] },
      { id: 'operators', title: 'Recommended operators & add-ons', context: 'GPU Operator, KubeVirt, Rook-Ceph, Cilium+Multus, MetalLB/kube-vip, ingress-nginx, cert-manager, kube-prometheus-stack, DCGM-exporter, Loki, Argo CD, plus ML add-ons.',
        questions: [
          'Which two add-ons are specifically for GPU observability?',
          'Why GitOps (Argo CD / Flux) in a lab?',
          'Which add-on would you install LAST and why?',
        ] },
      { id: 'bootstrap', title: 'Bootstrap checklist', context: 'A 14-step ordered list from "flash HPE firmware" through "Argo CD commits everything as YAML".',
        questions: [
          'Why is the BIOS firmware step before any OS install?',
          'Why are GPUs and the GPU Operator the last installs, not the first?',
          'What does committing everything to a repo at the end of the checklist enable?',
        ] },
    ],
  },

  /* ---------------------------------------------------- */
  'ha.html': {
    intro: {
      title: 'Make it survive: HA strategies.',
      context: 'With 3 servers you can build real HA — but the magic number "3" is also the limit. This chapter is about exactly what survives a node loss and how.',
      questions: [
        'Why is "3" the minimum for an HA quorum?',
        'What is the difference between availability and durability?',
      ],
    },
    sections: [
      { id: 'why3', title: 'Why 3 nodes specifically?', context: 'Quorum math: 3 nodes tolerate 1 loss; 2 nodes tolerate 0 (and risk split-brain); 5 nodes tolerate 2.',
        questions: [
          'Why is a 2-node cluster worse than a 1-node cluster for HA?',
          'How many losses can a 5-node etcd cluster tolerate?',
          'What component types beyond etcd use the same quorum math?',
        ] },
      { id: 'cp', title: 'Control-plane HA', context: 'Stacked control plane: all 3 nodes run etcd + apiserver + controller-manager + scheduler. Etcd is Raft; apiserver is stateless; controllers and scheduler use leader election.',
        questions: [
          'Why are kube-controller-manager and kube-scheduler active-passive instead of active-active?',
          'Why is etcd backup mentioned even though etcd is already HA?',
          'How long is the typical failover for the scheduler?',
        ] },
      { id: 'vip', title: 'VIP & load balancing with kube-vip', context: 'kube-vip runs as a static pod on each control plane node and ARP-announces a single VIP for the apiserver. Can also act as a Service LoadBalancer.',
        questions: [
          'Why use kube-vip instead of pointing clients at a single node IP?',
          'What does "ARP mode" actually do on the network?',
          'When would you switch from ARP to BGP mode?',
        ] },
      { id: 'workload', title: 'Workload HA', context: 'Run multiple replicas, spread with topologySpreadConstraints, protect drains with PodDisruptionBudgets. Use operators for stateful workloads.',
        questions: [
          'What does maxSkew: 1 actually constrain?',
          'Why does the PDB use minAvailable: 2 instead of maxUnavailable: 1?',
          'Why do stateful databases need an operator instead of a raw StatefulSet?',
        ] },
      { id: 'storage', title: 'Storage HA: Ceph & durability', context: 'Rook-Ceph with 3x replication tolerates 1 node loss. Mons are placed one per node. Avoid filling Ceph past ~70%.',
        questions: [
          'Why is the 70% fill threshold a hard rule, not a suggestion?',
          'What does CRUSH "failure domain = host" guarantee?',
          'How long does Ceph wait before marking an OSD out and rebalancing?',
        ] },
      { id: 'vm', title: 'KubeVirt: live migration & VM HA', context: 'evictionStrategy: LiveMigrate + RunStrategy: Always make VMs drain-safe and restart-safe. Live migration requires shared storage. GPU passthrough VMs cannot be live-migrated.',
        questions: [
          'Why does live migration require shared storage?',
          'Why can a passthrough-GPU VM not be live-migrated?',
          'What does RunStrategy: Always actually do?',
        ] },
      { id: 'gpu', title: 'GPU HA: there is no such thing', context: 'You cannot replicate a GPU. The mitigations are workload-level: spread replicas, use DCGM health checks, checkpoint long jobs.',
        questions: [
          'Why does the section flatly say GPU HA does not exist?',
          'What does DCGM-exporter let your alerting do?',
          'Why is checkpointing especially important for training jobs?',
        ] },
      { id: 'failure', title: 'Failure scenarios & what happens', context: 'A table of scenarios — power-off, NIC failure, A40 failure, dual-node loss, full power-cycle, bad driver upgrade.',
        questions: [
          'Which scenario takes the API server fully offline?',
          'What is the recovery for "two nodes lost simultaneously"?',
          'After a full cluster reboot, in what order do components come back?',
        ] },
      { id: 'runbook', title: 'Runbook: node maintenance & recovery', context: 'Concrete commands: cordon + drain, force live migration, restore etcd from snapshot.',
        questions: [
          'What does kubectl drain do that kubectl cordon does not?',
          'Why does the maintenance flow include "watch ceph -s" during the window?',
          'When restoring etcd from snapshot, why does only one node need the restore command?',
        ] },
    ],
  },

  /* ---------------------------------------------------- */
  'vm-density.html': {
    intro: {
      title: 'One VM per server, or two?',
      context: 'A decision you make before installing K8s: do you put a hypervisor underneath and run K8s nodes as VMs? And if so, do you carve each DL380 into 1 big VM or 2 NUMA-sized VMs?',
      questions: [
        'Why would anyone put a hypervisor BELOW Kubernetes?',
        'What is the most important thing to keep in mind when comparing 3 K8s nodes vs 6?',
      ],
    },
    sections: [
      { id: 'scope', title: 'What "VM per bare metal" means here', context: 'The question only matters if you put a hypervisor under K8s. Bare-metal K8s + KubeVirt is the alternative.',
        questions: [
          'What does a hypervisor underneath K8s give you that bare-metal install does not?',
          'In the diagram, where does KubeVirt sit relative to the hypervisor?',
        ] },
      { id: 'a', title: 'Configuration A — 1 VM per server', context: '3 K8s nodes, each with both A40s and most of the server\'s CPU/RAM. Coarse failure unit.',
        questions: [
          'Which workload type benefits most from Configuration A?',
          'Why is "single NUMA story per K8s node" still complicated, even with 1 VM?',
          'What is the biggest downside listed?',
        ] },
      { id: 'b', title: 'Configuration B — 2 VMs per server', context: '6 K8s nodes, each pinned to one NUMA socket and given one A40. Finer failure unit but more OS to manage.',
        questions: [
          'Why does splitting along NUMA lines make this configuration "NUMA-clean by construction"?',
          'What new problem does Configuration B create for 2-GPU training jobs?',
          'How many guest OSes does this configuration require?',
        ] },
      { id: 'side-by-side', title: 'Side-by-side comparison', context: 'A multi-row table comparing the two configurations across blast radius, NUMA, isolation, overhead, and snapshot cost.',
        questions: [
          'Which row of the table convinces you most?',
          'Both configurations have "3 physical failure domains" — why does the table emphasize that?',
        ] },
      { id: 'gpu', title: 'GPU passthrough & NUMA implications', context: 'A40s sit on specific PCIe root complexes. Pinning vCPUs to one socket and the local GPU gives the cleanest CUDA latency.',
        questions: [
          'Why does cross-NUMA CUDA traffic cost performance?',
          'What does the libvirt XML snippet pin vCPU 0 to?',
          'Why does Configuration B win this section cleanly?',
        ] },
      { id: 'quorum', title: 'Quorum & failure-domain math', context: 'More K8s nodes do not always mean better HA — running 6 etcd members on 3 servers is WORSE than 3 etcd members on 3 servers.',
        questions: [
          'Why is 6 etcd members on 3 physical hosts a bad idea?',
          'What is the right pattern for Configuration B?',
          'How would Ceph mons be placed in Configuration B?',
        ] },
      { id: 'overhead', title: 'Overhead: CPU, RAM, network, ops', context: 'The CPU/RAM tax of double virtualization is small. The bigger cost is operator attention — twice as many node objects.',
        questions: [
          'What is the rough host-CPU overhead added per extra VM?',
          'Which overhead does the section call "the real cost"?',
        ] },
      { id: 'maintenance', title: 'Upgrades & maintenance', context: 'Half-host rolling upgrades are unique to Configuration B. Hypervisor reboots affect both configurations equally.',
        questions: [
          'Why is rolling a kernel upgrade easier in Configuration B?',
          'When does the hypervisor advantage of Configuration B disappear?',
        ] },
      { id: 'hybrid', title: 'Hybrid & "splitting differently"', context: 'You are not forced to pick A or B exactly — bare-metal K8s, asymmetric layouts, dedicated cp VMs, or 3 nodes with vGPU are all valid.',
        questions: [
          'When does the "bare-metal K8s" option dominate everything else?',
          'What is the appeal of "dedicated control-plane VMs"?',
          'How does the vGPU option relate to the VM-density question?',
        ] },
      { id: 'recommendation', title: 'Recommendation for your lab', context: 'For a 3 × DL380 + 2 × A40 test/dev cluster: bare-metal K8s > Config B > Config A.',
        questions: [
          'What is the headline recommendation?',
          'Under what specific condition would you pick Configuration A anyway?',
          'What is the single reason to add a hypervisor layer at all?',
        ] },
    ],
  },

  /* ---------------------------------------------------- */
  'gpu-usage.html': {
    intro: {
      title: 'The main event — using GPUs.',
      context: 'How the NVIDIA + Kubernetes stack works, how to share an A40 four different ways, and how to hand GPUs (whole or sliced) to KubeVirt VMs.',
      questions: [
        'What is the single most important Helm chart you will install?',
        'Why does this chapter spend so much time on "sharing" instead of just running one workload per GPU?',
      ],
    },
    sections: [
      { id: 'stack', title: 'The NVIDIA / Kubernetes stack', context: 'Five components: driver, container toolkit, device plugin, DCGM, GPU Operator. The Operator bundles them.',
        questions: [
          'Which component advertises nvidia.com/gpu to the kubelet?',
          'What does the container toolkit inject into a running pod?',
          'Where does DCGM-exporter sit in the stack diagram?',
        ] },
      { id: 'operator', title: 'Installing the NVIDIA GPU Operator', context: 'A single Helm command installs driver, toolkit, device plugin, DCGM. Choose driver-on-host OR driver-in-container — not both.',
        questions: [
          'Why is "never both" emphasized for driver installation?',
          'Why is migManager set to false for A40?',
          'What is the first thing you check after installation?',
        ] },
      { id: 'firstpod', title: 'Your first GPU pod', context: 'Requesting nvidia.com/gpu: 1 in limits is the entire contract. Run nvidia-smi inside a pod to verify.',
        questions: [
          'Why is "limits" used instead of "requests"?',
          'What does the cuda-sample image confirm?',
        ] },
      { id: 'sharing', title: 'Four ways to share an A40', context: 'Exclusive, time-slicing, MPS, vGPU. The table gives you a clear decision rule per workload type.',
        questions: [
          'Which mode is the right default for a development notebook?',
          'Which mode is the right default for a critical training job?',
          'Which mode is mandatory for multi-tenant VMs?',
        ] },
      { id: 'timeslice', title: 'Sharing 1 — Time-slicing', context: 'A ConfigMap turns 1 A40 into N logical GPUs. No license, no host changes. Memory is NOT isolated.',
        questions: [
          'Why are time-sliced pods at risk of OOM?',
          'What is the trade-off when increasing replicas from 4 to 16?',
          'How would you apply time-slicing to only one node?',
        ] },
      { id: 'mps', title: 'Sharing 2 — MPS', context: 'Multi-Process Service — shared CUDA context for lower launch overhead. Same advertised count, different multiplexing.',
        questions: [
          'When is MPS measurably better than time-slicing?',
          'Why is MPS unsafe for untrusted tenants?',
        ] },
      { id: 'vgpu', title: 'Sharing 3 — vGPU', context: 'Hardware-level partitioning into mdev devices. Requires NVIDIA AI Enterprise license. Profiles range from A40-1B (1 GB) to A40-48Q (48 GB).',
        questions: [
          'Which profile would you use for a 13B-parameter LLM inference VM?',
          'Why must IOMMU be enabled in BIOS for vGPU to work?',
          'What is the difference between Q-series and C-series profiles?',
        ] },
      { id: 'exclusive', title: 'Sharing 4 — Exclusive', context: 'The default. One GPU, one workload. Use this for long training jobs.',
        questions: [
          'How do you "force" exclusive on a per-node basis?',
          'Why is exclusive the wrong default for inference?',
        ] },
      { id: 'kubevirt-gpu', title: 'GPUs in KubeVirt VMs', context: 'Mode A: PCI passthrough — whole GPU to one VM. Mode B: vGPU via mdev. Side-by-side table.',
        questions: [
          'What pre-step (host side) is required before passthrough works?',
          'Can a PCI-passthrough VM be live-migrated? Why or why not?',
          'Which mode is right for a single power user, vs. many small VDI users?',
        ] },
      { id: 'scheduling', title: 'Scheduling, affinity, and quotas', context: 'Topology Manager for NUMA, pod anti-affinity for DDP, ResourceQuotas per namespace, PriorityClasses for preemption.',
        questions: [
          'What does topologyManagerPolicy: single-numa-node guarantee?',
          'Why use Guaranteed QoS for GPU pods?',
          'How does a ResourceQuota stop a runaway notebook?',
        ] },
      { id: 'observability', title: 'Observability: DCGM & Grafana', context: 'A ServiceMonitor wires DCGM into Prometheus. Key metrics include GPU util, memory, temp, power, XID errors.',
        questions: [
          'If DCGM_FI_DEV_GPU_UTIL is consistently below 30%, what is likely wrong?',
          'Which metric should trigger an immediate "investigate" alert?',
          'What is an XID error?',
        ] },
      { id: 'workloads', title: 'End-to-end workloads', context: 'Three full manifests: PyTorch DDP, Triton inference with time-slicing, KubeVirt VM with vGPU.',
        questions: [
          'Why does the PyTorch DDP example use one replica per A40, not per server?',
          'Why does the Triton example use 6 replicas instead of 3?',
          'What storage class is the Jupyter VM\'s root disk on?',
        ] },
      { id: 'troubleshooting', title: 'Troubleshooting', context: 'A symptom-to-fix table for the most common GPU-on-K8s failures.',
        questions: [
          'If a pod stays Pending with "Insufficient nvidia.com/gpu", what is the first thing to check?',
          'What does XID 79 typically indicate?',
          'A vGPU VM throttles after 20 minutes — what is the likely cause?',
        ] },
    ],
  },

};
