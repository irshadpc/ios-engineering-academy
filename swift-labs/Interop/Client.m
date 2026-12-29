#import <Foundation/Foundation.h>
#import "ReceiptKit-Swift.h"

int main(void) {
    @autoreleasepool {
#ifdef OLD_SELECTOR
        [ACAReceipt progress:50];
#else
        if (![[ACAReceipt labelForPercent:50] isEqualToString:@"50%"]) return 1;
        if (![[ACAReceipt labelForPercent:100] isEqualToString:@"100%"]) return 2;
        if (![[ACAReceipt labelForPercent:-1] isEqualToString:@"Invalid"]) return 3;
        if (![[ACAReceipt labelForPercent:101] isEqualToString:@"Invalid"]) return 4;
#endif
    }
    return 0;
}
