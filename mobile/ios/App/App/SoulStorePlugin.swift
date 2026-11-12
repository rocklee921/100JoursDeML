import Capacitor
import StoreKit

/// Abonnement Soul Pro avec StoreKit 2 : prix, achat, restauration et droits actifs.
/// Inactif tant que les produits n'existent pas dans App Store Connect (PRO_CFG.enabled = false côté web).
@objc(SoulStorePlugin)
public class SoulStorePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SoulStorePlugin"
    public let jsName = "SoulStore"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "entitlements", returnType: CAPPluginReturnPromise)
    ]
    private var updates: Task<Void, Never>?

    override public func load() {
        // Renouvellements, remboursements, achats validés ailleurs : on termine chaque transaction reçue.
        updates = Task.detached {
            for await result in Transaction.updates {
                if case .verified(let t) = result { await t.finish() }
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let list = try await Product.products(for: ids)
                var out: [[String: Any]] = []
                for p in list {
                    // Essai gratuit réglé dans App Store Connect (offre de lancement) et droit d'en profiter (une fois par groupe).
                    var trialDays = 0
                    if let offer = p.subscription?.introductoryOffer, offer.paymentMode == .freeTrial {
                        let u = offer.period.unit
                        trialDays = offer.period.value * (u == .day ? 1 : u == .week ? 7 : u == .month ? 30 : 365)
                    }
                    let eligible = await p.subscription?.isEligibleForIntroOffer ?? false
                    out.append(["id": p.id, "price": p.displayPrice, "name": p.displayName, "trialDays": trialDays, "eligible": eligible])
                }
                call.resolve(["products": out])
            } catch { call.reject("Produits indisponibles") }
        }
    }

    @objc func buy(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("Produit manquant"); return }
        Task {
            do {
                guard let product = try await Product.products(for: [id]).first else { call.reject("Produit introuvable"); return }
                switch try await product.purchase() {
                case .success(let result):
                    guard case .verified(let t) = result else { call.resolve(["ok": false, "state": "unverified"]); return }
                    await t.finish()
                    call.resolve(["ok": true, "state": "purchased"])
                case .userCancelled: call.resolve(["ok": false, "state": "cancelled"])
                case .pending: call.resolve(["ok": false, "state": "pending"])
                @unknown default: call.resolve(["ok": false, "state": "unknown"])
                }
            } catch { call.reject("Achat impossible") }
        }
    }

    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync(); call.resolve(["ok": true]) } catch { call.reject("Restauration impossible") }
        }
    }

    @objc func entitlements(_ call: CAPPluginCall) {
        Task {
            var ids: [String] = []
            for await result in Transaction.currentEntitlements {
                if case .verified(let t) = result, t.revocationDate == nil { ids.append(t.productID) }
            }
            call.resolve(["ids": ids])
        }
    }
}
