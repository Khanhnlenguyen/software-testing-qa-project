using System.Globalization;

namespace MethodLibrary.Corrected;

/// <summary>
/// Bản cài đặt lại 13 hàm của MethodLibrary.dll đúng theo đặc tả trong đề bài.
/// Tên và chữ ký hàm giữ nguyên để chạy được cùng bộ dữ liệu kiểm thử với bản gốc.
/// </summary>
public sealed class CorrectedLibrary
{
    private static readonly (int Size, decimal Price)[] ElectricityTiers =
        [(50, 1484), (50, 1533), (100, 1786), (100, 2242), (100, 2503), (int.MaxValue, 2587)];

    private const decimal VatRate = 1.1m;

    public bool primeCheck(int num)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(num);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(num, 1000);
        if (num < 2) return false;
        for (var divisor = 2; divisor * divisor <= num; divisor++)
            if (num % divisor == 0) return false;
        return true;
    }

    /// <summary>Lịch Gregory bắt đầu từ năm 1582. Sửa LIB-01 và LIB-02.</summary>
    public bool IsLeapYear(int n)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(n, 1582);
        return n % 4 == 0 && (n % 100 != 0 || n % 400 == 0);
    }

    /// <summary>Chỉ nhận chuỗi khác rỗng gồm các ký tự 0 và 1. Sửa LIB-03.</summary>
    public long BinToDec(string? sbin)
    {
        if (string.IsNullOrEmpty(sbin) || sbin.Any(digit => digit is not ('0' or '1')))
            throw new FormatException("Chuỗi nhị phân chỉ gồm các ký tự 0 và 1.");
        return Convert.ToInt64(sbin, 2);
    }

    /// <summary>Ba cạnh phải dương và thỏa bất đẳng thức tam giác. Sửa LIB-04.</summary>
    public string Triangle(int a, int b, int c)
    {
        long[] sides = [a, b, c];
        Array.Sort(sides);
        if (sides[0] <= 0 || sides[0] + sides[1] <= sides[2]) return "";
        if (a == b && b == c) return "Equilateral";
        return a == b || b == c || a == c ? "Isosceles" : "Scalene";
    }

    /// <summary>Tính nghiệm kép theo -b / 2a và biệt thức bằng long. Sửa LIB-05 và LIB-06.</summary>
    public string SolveQuadratic(int a, int b, int c, out float x1, out float x2)
    {
        x1 = x2 = float.NaN;
        if (a == 0)
        {
            if (b == 0) return c == 0 ? "Vô số nghiệm" : "Vô nghiệm";
            x1 = x2 = (float)(-(double)c / b);
            return "Có 1 nghiệm";
        }

        var delta = (Int128)b * b - (Int128)4 * a * c;
        if (delta < 0) return "Vô nghiệm";
        var root = Math.Sqrt((double)delta);
        x1 = (float)((-b - root) / (2.0 * a));
        x2 = (float)((-b + root) / (2.0 * a));
        return delta == 0 ? "Có nghiệm kép" : "Có 2 nghiệm phân biệt";
    }

    /// <summary>Trả về -1 khi chỉ số âm hoặc chỉ số mới nhỏ hơn chỉ số cũ. Sửa LIB-07.</summary>
    public double TinhTienDien(int chiSoCu, int chiSoMoi)
    {
        if (chiSoCu < 0 || chiSoMoi < chiSoCu) return -1;
        var left = chiSoMoi - chiSoCu;
        var cost = 0m;
        foreach (var (size, price) in ElectricityTiers)
        {
            var units = Math.Min(left, size);
            cost += units * price;
            left -= units;
        }
        return (double)(cost * VatRate);
    }

    /// <summary>Tìm k nhỏ nhất sao cho s = 1 + 2 + … + k lớn hơn s0. Sửa LIB-08.</summary>
    public long Sum(long s0, out long s)
    {
        long k = 0;
        s = 0;
        while (s <= s0) s += ++k;
        return k;
    }

    /// <summary>Xóa n ký tự kể từ vị trí p. Tham số ngoài miền thì giữ nguyên chuỗi. Sửa LIB-09.</summary>
    public string HuyChuoi(string? s, int n, int p)
    {
        if (string.IsNullOrEmpty(s) || n <= 0 || p < 0 || p >= s.Length) return s ?? "";
        return s.Remove(p, Math.Min(n, s.Length - p));
    }

    /// <summary>Thay mọi lần xuất hiện của s2 trong s1 bằng s3. Sửa LIB-10.</summary>
    public string ThayThe(string? s1, string? s2, string? s3) =>
        string.IsNullOrEmpty(s1) || string.IsNullOrEmpty(s2)
            ? s1 ?? ""
            : s1.Replace(s2, s3, StringComparison.Ordinal);

    /// <summary>Phần tử lớn nhất, hoặc int.MaxValue khi mảng rỗng. Sửa LIB-11.</summary>
    public int Largest(int[] a) => a.Length == 0 ? int.MaxValue : a.Max();

    public bool IsSymmetry(int[] a, int n)
    {
        for (int left = 0, right = n - 1; left < right; left++, right--)
            if (a[left] != a[right]) return false;
        return true;
    }

    public void QuickSort(int[] list, int left, int right)
    {
        if (left >= right) return;
        var pivot = list[left + (right - left) / 2];
        int low = left, high = right;
        while (low <= high)
        {
            while (list[low] < pivot) low++;
            while (list[high] > pivot) high--;
            if (low > high) break;
            (list[low], list[high]) = (list[high], list[low]);
            low++;
            high--;
        }
        QuickSort(list, left, high);
        QuickSort(list, low, right);
    }

    public int Max(int a, int b, int c)
    {
        foreach (var value in (int[])[a, b, c])
            if (value is < 1 or > 50)
                throw new ArgumentOutOfRangeException(nameof(a), value.ToString(CultureInfo.InvariantCulture), "Mỗi số phải nằm trong khoảng 1–50.");
        return Math.Max(a, Math.Max(b, c));
    }
}
